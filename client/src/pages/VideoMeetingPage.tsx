import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  LogOut,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import { useWebRTC } from "@/hooks/useWebRTC";
import { getDevSocketIdentity } from "@/lib/devIdentity";
import { MeetingAudioMixer } from "@/services/meetingAudioMixer";
import api from "@/services/api";

interface InviteMeetingInfo {
  _id: string;
  title: string;
  status: string;
  startedAt?: string | null;
}

function VideoTile({
  stream,
  displayName,
  muted,
  cameraOff,
  isLocal = false,
  connectionState,
}: {
  stream: MediaStream | null;
  displayName: string;
  muted: boolean;
  cameraOff: boolean;
  isLocal?: boolean;
  connectionState?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
    if (!isLocal && audioRef.current && stream) {
      audioRef.current.srcObject = stream;
    }
  }, [isLocal, stream]);

  return (
    <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-[#E8EAF2] bg-[#172033] shadow-sm">
      {!isLocal && <audio ref={audioRef} autoPlay playsInline />}
      {stream && !cameraOff ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={`h-full w-full object-cover ${isLocal ? "scale-x-[-1]" : ""}`}
        />
      ) : (
        <div className="flex flex-col items-center gap-2 text-slate-300">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#6D5AE6]/20 text-lg font-semibold text-[#8B7CF6]">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
          <span className="text-xs text-slate-400">Camera off</span>
        </div>
      )}

      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
        <span className="rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
          {displayName} {isLocal ? "(You)" : ""}
        </span>
        <div className="flex items-center gap-1.5">
          {connectionState && connectionState !== "connected" && (
            <span className="rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] text-slate-300">
              {connectionState}
            </span>
          )}
          {muted && (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EF4444] text-white">
              <MicOff className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VideoMeetingPage() {
  const { inviteToken } = useParams<{ inviteToken: string }>();
  const navigate = useNavigate();

  const [meetingInfo, setMeetingInfo] = useState<InviteMeetingInfo | null>(
    null
  );
  const [validating, setValidating] = useState(true);
  const [validateError, setValidateError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTranscript, setShowTranscript] = useState(true);
  const mixerRef = useRef<MeetingAudioMixer | null>(null);

  const devIdentity = useMemo(() => getDevSocketIdentity(), []);
  const webrtc = useWebRTC(devIdentity.userId, devIdentity.authToken);

  // Dynamically add remote audio tracks to host's mixer
  useEffect(() => {
    const mixer = mixerRef.current;
    if (!mixer || !webrtc.isHost) return;
    for (const p of webrtc.participants) {
      if (p.stream) {
        for (const track of p.stream.getAudioTracks()) {
          mixer.addTrack(track);
        }
      }
    }
  }, [webrtc.isHost, webrtc.participants]);

  useEffect(() => {
    return () => {
      mixerRef.current?.stop();
      mixerRef.current = null;
    };
  }, []);

  const handleStartHostStt = async () => {
    const activeId = webrtc.meetingId || meetingInfo?._id;
    if (!activeId || !webrtc.isHost) return;

    webrtc.startHostTranscription(activeId);
    const mixer = new MeetingAudioMixer((base64Pcm16) => {
      webrtc.sendMixedAudioChunk(activeId, base64Pcm16);
    });
    mixerRef.current = mixer;
    await mixer.start(webrtc.localStream);
    for (const p of webrtc.participants) {
      if (p.stream) {
        for (const track of p.stream.getAudioTracks()) {
          mixer.addTrack(track);
        }
      }
    }
  };

  useEffect(() => {
    if (!inviteToken) return;
    setValidating(true);
    setValidateError(null);

    api
      .get<{ meeting: InviteMeetingInfo }>(
        `/meetings/invite/${inviteToken}/validate`
      )
      .then((res) => {
        setMeetingInfo(res.data.meeting);
      })
      .catch((err) => {
        setValidateError(
          err?.response?.data?.error ?? "Invalid or expired invitation link."
        );
      })
      .finally(() => setValidating(false));
  }, [inviteToken]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteToken || !displayName.trim()) return;
    setJoining(true);
    try {
      await webrtc.joinCall(inviteToken, displayName.trim());
    } finally {
      setJoining(false);
    }
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLeave = () => {
    mixerRef.current?.stop();
    mixerRef.current = null;
    webrtc.leaveCall();
    navigate("/dashboard");
  };

  const handleEndMeeting = async () => {
    const id = webrtc.meetingId || meetingInfo?._id;
    mixerRef.current?.stop();
    mixerRef.current = null;
    webrtc.leaveCall();
    if (id) {
      await api.post(`/meetings/${id}/stop`).catch(() => {});
    }
    navigate("/dashboard");
  };

  if (validating) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-8 text-sm text-[#64748B] shadow-xs">
          Validating meeting invitation...
        </div>
      </div>
    );
  }

  if (validateError || !meetingInfo) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <div className="w-full max-w-md rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-[#EF4444]" />
          <h1 className="mt-4 text-lg font-semibold text-[#172033]">
            Unable to Join Meeting
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {validateError ?? "Invitation not found."}
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#6D5AE6] px-4 py-2 text-sm font-medium text-white hover:bg-[#5b48d6]"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!webrtc.joined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
        <form
          onSubmit={handleJoin}
          className="w-full max-w-md rounded-2xl border border-[#E8EAF2] bg-[#FFFFFF] p-8 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="Vinxa" className="h-8 w-8 rounded-lg" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D5AE6]">
                Vinxa Video Meeting
              </p>
              <h1 className="text-lg font-semibold text-[#172033]">
                {meetingInfo.title}
              </h1>
            </div>
          </div>

          <div className="mt-6">
            <label
              htmlFor="displayName"
              className="block text-xs font-medium text-[#64748B]"
            >
              Your Display Name
            </label>
            <input
              id="displayName"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Enter your name"
              className="mt-1.5 w-full rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#172033] outline-none focus:border-[#6D5AE6] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#6D5AE6]/15"
            />
          </div>

          {webrtc.error && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#EF4444]/25 bg-[#EF4444]/5 px-3 py-2 text-xs text-[#EF4444]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{webrtc.error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={joining || !displayName.trim()}
            className="mt-6 w-full rounded-lg bg-[#6D5AE6] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#5b48d6] disabled:opacity-60"
          >
            {joining ? "Joining..." : "Join Video Meeting"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#172033]">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8EAF2] bg-[#FFFFFF] px-6 py-3.5">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="Vinxa" className="h-7 w-7 rounded-lg" />
          <div>
            <h1 className="text-base font-semibold text-[#172033]">
              {meetingInfo.title}
            </h1>
            <p className="text-xs text-[#64748B]">
              Status: {meetingInfo.status}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!webrtc.turnConfigured && (
            <span className="hidden rounded-full border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-2.5 py-1 text-[11px] font-medium text-[#F59E0B] sm:inline-flex">
              STUN-only (No TURN)
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8EAF2] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#172033]">
            <Users className="h-3.5 w-3.5 text-[#6D5AE6]" />
            {webrtc.participants.length + 1} in call
          </span>
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
          >
            <FileText className="h-3.5 w-3.5 text-[#6D5AE6]" />
            Transcript
          </button>
        </div>
      </header>

      {/* Video Grid + Live Transcript Panel */}
      <main className="flex flex-1 flex-col gap-6 p-6 lg:flex-row">
        <div className="flex-1">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2">
            <VideoTile
              stream={webrtc.localStream}
              displayName={displayName}
              muted={webrtc.muted}
              cameraOff={webrtc.cameraOff}
              isLocal
            />
            {webrtc.participants.map((p) => (
              <VideoTile
                key={p.socketId}
                stream={p.stream}
                displayName={p.displayName}
                muted={p.muted}
                cameraOff={p.cameraOff}
                connectionState={p.connectionState}
              />
            ))}
          </div>
        </div>

        {showTranscript && (
          <aside className="flex w-full flex-col rounded-2xl border border-[#E8EAF2] bg-[#FFFFFF] p-4 shadow-xs lg:w-96">
            <div className="flex items-center justify-between border-b border-[#E8EAF2] pb-3">
              <div>
                <h2 className="text-sm font-semibold text-[#172033]">
                  Live Transcript
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  GNANI STT:{" "}
                  <span className="font-medium text-[#172033]">
                    {webrtc.sttStatus}
                  </span>
                </p>
              </div>
              {webrtc.isHost &&
                webrtc.sttStatus !== "live" &&
                webrtc.sttStatus !== "connecting" && (
                  <button
                    type="button"
                    onClick={handleStartHostStt}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D5AE6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#5b48d6]"
                  >
                    <Radio className="h-3.5 w-3.5" />
                    Start STT
                  </button>
                )}
            </div>

            {webrtc.sttError && (
              <div className="mt-3 rounded-lg border border-[#EF4444]/25 bg-[#EF4444]/5 p-2.5 text-xs text-[#EF4444]">
                {webrtc.sttError}
              </div>
            )}

            <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto">
              {webrtc.finalSegments.length === 0 && !webrtc.interimText && (
                <p className="text-xs text-[#64748B]">
                  {webrtc.sttStatus === "live"
                    ? "Listening to mixed meeting audio..."
                    : "Host can start live GNANI transcription."}
                </p>
              )}

              {webrtc.finalSegments.map((seg) => (
                <div
                  key={seg.segmentId}
                  className="rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] p-2.5 text-xs text-[#172033]"
                >
                  <p>{seg.text}</p>
                  <p className="mt-1 text-[10px] text-[#64748B]">
                    {(seg.startTimeMs / 1000).toFixed(1)}s –{" "}
                    {(seg.endTimeMs / 1000).toFixed(1)}s
                  </p>
                </div>
              ))}

              {webrtc.interimText && (
                <div className="rounded-lg border border-[#8B7CF6]/30 bg-[#6D5AE6]/5 p-2.5 text-xs italic text-[#6D5AE6]">
                  {webrtc.interimText}
                </div>
              )}
            </div>
          </aside>
        )}
      </main>

      {/* Bottom Toolbar */}
      <footer className="border-t border-[#E8EAF2] bg-[#FFFFFF] px-6 py-4">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={webrtc.toggleMic}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
              webrtc.muted
                ? "border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]"
                : "border-[#E8EAF2] bg-[#F8FAFC] text-[#172033] hover:bg-[#E8EAF2]/50"
            }`}
          >
            {webrtc.muted ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
            <span>{webrtc.muted ? "Unmute" : "Mute"}</span>
          </button>

          <button
            type="button"
            onClick={webrtc.toggleCamera}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
              webrtc.cameraOff
                ? "border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]"
                : "border-[#E8EAF2] bg-[#F8FAFC] text-[#172033] hover:bg-[#E8EAF2]/50"
            }`}
          >
            {webrtc.cameraOff ? (
              <VideoOff className="h-4 w-4" />
            ) : (
              <Video className="h-4 w-4" />
            )}
            <span>{webrtc.cameraOff ? "Start Video" : "Stop Video"}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 rounded-xl border border-[#6D5AE6]/30 bg-[#6D5AE6]/5 px-4 py-2.5 text-sm font-medium text-[#6D5AE6] hover:bg-[#6D5AE6]/10"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span>{copied ? "Copied!" : "Copy Invite"}</span>
          </button>

          <button
            type="button"
            onClick={handleLeave}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F8FAFC]"
          >
            <LogOut className="h-4 w-4" />
            <span>Leave</span>
          </button>

          {webrtc.isHost && (
            <button
              type="button"
              onClick={handleEndMeeting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#EF4444] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#dc2626]"
            >
              <PhoneOff className="h-4 w-4" />
              <span>End Meeting</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
