import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import api from "@/services/api";
import type { FinalTranscriptSegment } from "./useGeminiLiveStt";

export interface RemoteParticipant {
  socketId: string;
  userId: string;
  displayName: string;
  isHost: boolean;
  muted: boolean;
  cameraOff: boolean;
  stream: MediaStream | null;
  connectionState: RTCPeerConnectionState | "new";
}

export type SttStatus = "idle" | "connecting" | "live" | "paused" | "stopped" | "error";

function getSocketOrigin(): string {
  const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (apiUrl && apiUrl.startsWith("http")) {
    return new URL(apiUrl).origin;
  }
  return "http://localhost:5000";
}

export function useWebRTC(userId: string, authToken: string) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [participants, setParticipants] = useState<RemoteParticipant[]>([]);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [joined, setJoined] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [turnConfigured, setTurnConfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live transcript state
  const [sttStatus, setSttStatus] = useState<SttStatus>("idle");
  const [sttError, setSttError] = useState<string | null>(null);
  const [interimText, setInterimText] = useState("");
  const [finalSegments, setFinalSegments] = useState<FinalTranscriptSegment[]>(
    []
  );

  const socketRef = useRef<Socket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const remoteStreamsRef = useRef<Map<string, MediaStream>>(new Map());
  const iceServersRef = useRef<RTCIceServer[]>([
    { urls: ["stun:stun.l.google.com:19302"] },
  ]);

  const flushPendingIce = useCallback(async (remoteSocketId: string) => {
    const pc = peersRef.current.get(remoteSocketId);
    const queued = pendingIceRef.current.get(remoteSocketId);
    if (!pc || !pc.remoteDescription || !queued?.length) return;

    pendingIceRef.current.delete(remoteSocketId);
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.warn("[WebRTC] Failed to add queued ICE candidate:", err);
      }
    }
  }, []);

  const closePeer = useCallback((remoteSocketId: string) => {
    const pc = peersRef.current.get(remoteSocketId);
    if (pc) {
      pc.close();
      peersRef.current.delete(remoteSocketId);
    }
    pendingIceRef.current.delete(remoteSocketId);
    remoteStreamsRef.current.delete(remoteSocketId);
    setParticipants((prev) =>
      prev.filter((p) => p.socketId !== remoteSocketId)
    );
  }, []);

  const createPeerConnection = useCallback(
    (remoteSocketId: string, initiator: boolean) => {
      const existing = peersRef.current.get(remoteSocketId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers: iceServersRef.current });
      peersRef.current.set(remoteSocketId, pc);

      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.onicecandidate = (event) => {
        if (event.candidate && socketRef.current) {
          console.debug("[WebRTC] ICE candidate sent to", remoteSocketId);
          socketRef.current.emit("webrtc:ice-candidate", {
            targetSocketId: remoteSocketId,
            candidate: event.candidate,
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        console.debug(
          `[WebRTC] ICE state (${remoteSocketId}):`,
          pc.iceConnectionState
        );
      };

      pc.onsignalingstatechange = () => {
        console.debug(
          `[WebRTC] Signaling state (${remoteSocketId}):`,
          pc.signalingState
        );
      };

      pc.ontrack = (event) => {
        console.debug("[WebRTC] Remote track received:", event.track.kind, "from", remoteSocketId);
        let stream = event.streams[0];
        if (!stream) {
          stream =
            remoteStreamsRef.current.get(remoteSocketId) ?? new MediaStream();
          stream.addTrack(event.track);
        }
        remoteStreamsRef.current.set(remoteSocketId, stream);

        setParticipants((prev) =>
          prev.map((p) =>
            p.socketId === remoteSocketId ? { ...p, stream } : p
          )
        );
      };

      pc.onconnectionstatechange = () => {
        setParticipants((prev) =>
          prev.map((p) =>
            p.socketId === remoteSocketId
              ? { ...p, connectionState: pc.connectionState }
              : p
          )
        );
      };

      if (initiator) {
        void (async () => {
          try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            console.debug("[WebRTC] Offer sent to", remoteSocketId);
            socketRef.current?.emit("webrtc:offer", {
              targetSocketId: remoteSocketId,
              sdp: pc.localDescription,
            });
          } catch (err) {
            console.error("[WebRTC] Failed to create offer:", err);
          }
        })();
      }

      return pc;
    },
    []
  );

  const leaveCall = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit("meeting:leave");
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    for (const pc of peersRef.current.values()) {
      pc.close();
    }
    peersRef.current.clear();
    pendingIceRef.current.clear();
    remoteStreamsRef.current.clear();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }

    setLocalStream(null);
    setParticipants([]);
    setJoined(false);
    setSttStatus("stopped");
  }, []);

  const joinCall = useCallback(
    async (inviteToken: string, displayName: string) => {
      setError(null);

      try {
        try {
          const iceRes = await api.get<{
            iceServers: RTCIceServer[];
            turnConfigured?: boolean;
          }>("/meetings/ice-config");
          if (iceRes.data.iceServers?.length) {
            iceServersRef.current = iceRes.data.iceServers;
          }
          setTurnConfigured(Boolean(iceRes.data.turnConfigured));
        } catch {
          setTurnConfigured(false);
        }

        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });
        } catch (mediaErr) {
          console.error("[WebRTC] Media permission error:", mediaErr);
          throw new Error(
            "Camera or microphone permission denied or device unavailable."
          );
        }

        localStreamRef.current = stream;
        setLocalStream(stream);

        const socket = io(getSocketOrigin(), {
          transports: ["websocket", "polling"],
          auth: { token: authToken, userId },
        });
        socketRef.current = socket;

        socket.on("disconnect", (reason) => {
          console.debug("[WebRTC] Socket disconnected:", reason);
        });

        await new Promise<void>((resolve, reject) => {
          socket.once("connect", () => {
            console.debug("[WebRTC] Socket connected:", socket.id);
            resolve();
          });
          socket.once("connect_error", (err) => reject(err));
        });

        socket.on(
          "meeting:participant-joined",
          ({
            participant,
          }: {
            participant: Omit<RemoteParticipant, "stream" | "connectionState">;
          }) => {
            console.debug("[WebRTC] Participant joined:", participant.displayName);
            setParticipants((prev) => {
              if (prev.some((p) => p.socketId === participant.socketId)) {
                return prev;
              }
              return [
                ...prev,
                { ...participant, stream: null, connectionState: "new" },
              ];
            });
            createPeerConnection(participant.socketId, true);
          }
        );

        socket.on(
          "meeting:participant-left",
          ({ socketId }: { socketId: string }) => {
            console.debug("[WebRTC] Participant left:", socketId);
            closePeer(socketId);
          }
        );

        socket.on(
          "webrtc:offer",
          async ({
            fromSocketId,
            sdp,
          }: {
            fromSocketId: string;
            sdp: RTCSessionDescriptionInit;
          }) => {
            console.debug("[WebRTC] Offer received from", fromSocketId);
            const pc = createPeerConnection(fromSocketId, false);
            const polite = (socket.id ?? "") < fromSocketId;

            try {
              if (pc.signalingState !== "stable") {
                if (!polite) {
                  console.debug("[WebRTC] Ignoring colliding offer (impolite)");
                  return;
                }
                await pc.setLocalDescription({ type: "rollback" });
              }
              await pc.setRemoteDescription(new RTCSessionDescription(sdp));
              await flushPendingIce(fromSocketId);
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              console.debug("[WebRTC] Answer sent to", fromSocketId);
              socket.emit("webrtc:answer", {
                targetSocketId: fromSocketId,
                sdp: pc.localDescription,
              });
            } catch (err) {
              console.error("[WebRTC] Error handling offer:", err);
            }
          }
        );

        socket.on(
          "webrtc:answer",
          async ({
            fromSocketId,
            sdp,
          }: {
            fromSocketId: string;
            sdp: RTCSessionDescriptionInit;
          }) => {
            console.debug("[WebRTC] Answer received from", fromSocketId);
            const pc = peersRef.current.get(fromSocketId);
            if (!pc) return;
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(sdp));
              await flushPendingIce(fromSocketId);
            } catch (err) {
              console.error("[WebRTC] Error handling answer:", err);
            }
          }
        );

        socket.on(
          "webrtc:ice-candidate",
          async ({
            fromSocketId,
            candidate,
          }: {
            fromSocketId: string;
            candidate: RTCIceCandidateInit;
          }) => {
            const pc = peersRef.current.get(fromSocketId);
            if (!pc || !pc.remoteDescription) {
              const queue = pendingIceRef.current.get(fromSocketId) ?? [];
              queue.push(candidate);
              pendingIceRef.current.set(fromSocketId, queue);
              return;
            }
            try {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (err) {
              console.warn("[WebRTC] Error adding ICE candidate:", err);
            }
          }
        );

        socket.on(
          "webrtc:media-state",
          ({
            socketId,
            muted: m,
            cameraOff: c,
          }: {
            socketId: string;
            muted: boolean;
            cameraOff: boolean;
          }) => {
            setParticipants((prev) =>
              prev.map((p) =>
                p.socketId === socketId ? { ...p, muted: m, cameraOff: c } : p
              )
            );
          }
        );

        // Live transcript events
        socket.on("stt:ready", () => setSttStatus("live"));
        socket.on("stt:interim", (p: { text?: string }) => {
          if (p?.text) setInterimText(p.text);
        });
        socket.on("transcript:final", (seg: FinalTranscriptSegment) => {
          setInterimText("");
          setFinalSegments((prev) =>
            prev.some((s) => s.segmentId === seg.segmentId)
              ? prev
              : [...prev, seg]
          );
        });
        socket.on("stt:error", (p: { error?: string }) => {
          setSttStatus("error");
          if (p?.error) setSttError(p.error);
        });
        socket.on("stt:closed", () => setSttStatus("paused"));

        await new Promise<void>((resolve, reject) => {
          socket.emit(
            "webrtc:join",
            { inviteToken, displayName },
            (res: {
              ok: boolean;
              error?: string;
              meetingId?: string;
              self?: { isHost: boolean };
              participants?: Omit<
                RemoteParticipant,
                "stream" | "connectionState"
              >[];
            }) => {
              if (!res.ok) {
                reject(new Error(res.error ?? "Failed to join meeting"));
                return;
              }
              console.debug("[WebRTC] Joined meeting room:", res.meetingId);
              setMeetingId(res.meetingId ?? null);
              setIsHost(Boolean(res.self?.isHost));
              setParticipants(
                (res.participants ?? []).map((p) => ({
                  ...p,
                  stream: null,
                  connectionState: "new",
                }))
              );
              setJoined(true);
              resolve();
            }
          );
        });
      } catch (err) {
        leaveCall();
        const message =
          err instanceof Error ? err.message : "Failed to join video call.";
        setError(message);
        throw err;
      }
    },
    [
      authToken,
      closePeer,
      createPeerConnection,
      flushPendingIce,
      leaveCall,
      userId,
    ]
  );

  const startHostTranscription = useCallback((activeMeetingId: string) => {
    if (!socketRef.current?.connected) return;
    setSttError(null);
    setSttStatus("connecting");
    socketRef.current.emit("stt:start", { meetingId: activeMeetingId });
  }, []);

  const sendMixedAudioChunk = useCallback(
    (activeMeetingId: string, audioBase64: string) => {
      if (!socketRef.current?.connected) return;
      socketRef.current.emit("stt:audio", {
        meetingId: activeMeetingId,
        audioBase64,
      });
    },
    []
  );

  const toggleMic = useCallback(() => {
    if (!localStreamRef.current) return;
    const nextMuted = !muted;
    localStreamRef.current
      .getAudioTracks()
      .forEach((t) => (t.enabled = !nextMuted));
    setMuted(nextMuted);
    socketRef.current?.emit("webrtc:media-state", {
      muted: nextMuted,
      cameraOff,
    });
  }, [cameraOff, muted]);

  const toggleCamera = useCallback(() => {
    if (!localStreamRef.current) return;
    const nextOff = !cameraOff;
    localStreamRef.current
      .getVideoTracks()
      .forEach((t) => (t.enabled = !nextOff));
    setCameraOff(nextOff);
    socketRef.current?.emit("webrtc:media-state", {
      muted,
      cameraOff: nextOff,
    });
  }, [cameraOff, muted]);

  useEffect(() => {
    return () => {
      leaveCall();
    };
  }, [leaveCall]);

  return {
    localStream,
    participants,
    muted,
    cameraOff,
    joined,
    isHost,
    meetingId,
    turnConfigured,
    error,
    sttStatus,
    sttError,
    interimText,
    finalSegments,
    joinCall,
    leaveCall,
    toggleMic,
    toggleCamera,
    startHostTranscription,
    sendMixedAudioChunk,
  };
}
