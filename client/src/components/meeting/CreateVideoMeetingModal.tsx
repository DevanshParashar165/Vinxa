import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Copy, Loader2, Video, X, ArrowRight } from "lucide-react";
import { getDevSocketIdentity } from "@/lib/devIdentity";
import api from "@/services/api";

export interface CreateVideoMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreateVideoMeetingModal({
  isOpen,
  onClose,
}: CreateVideoMeetingModalProps) {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const devIdentity = getDevSocketIdentity();
      const meetingTitle =
        title.trim() || `Video Meeting ${new Date().toLocaleTimeString()}`;

      const { data: meetingRes } = await api.post<{
        meeting: { _id: string };
      }>("/meetings", {
        title: meetingTitle,
        status: "recording",
      });

      const { data: inviteRes } = await api.post<{
        inviteToken: string;
        inviteUrl: string;
      }>(
        `/meetings/${meetingRes.meeting._id}/invite`,
        {},
        {
          headers: {
            "x-vinxa-user": devIdentity.userId,
          },
        }
      );

      const publicOrigin =
        (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined) ||
        window.location.origin;
      setInviteToken(inviteRes.inviteToken);
      setInviteUrl(`${publicOrigin}/meet/${inviteRes.inviteToken}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create video meeting."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleJoin = () => {
    if (!inviteToken) return;
    onClose();
    navigate(`/meet/${inviteToken}`);
  };

  const handleResetAndClose = () => {
    setTitle("");
    setInviteUrl(null);
    setInviteToken(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-[#E8EAF2] bg-[#FFFFFF] p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6D5AE6]/10 text-[#6D5AE6]">
              <Video className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-[#172033]">
              Create Video Meeting
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!inviteUrl ? (
          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="videoMeetingTitle"
                className="block text-xs font-medium text-[#64748B]"
              >
                Meeting Title
              </label>
              <input
                id="videoMeetingTitle"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Product Sync"
                className="mt-1.5 w-full rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#172033] outline-none focus:border-[#6D5AE6] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#6D5AE6]/15"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-[#EF4444]/25 bg-[#EF4444]/5 px-3 py-2 text-xs text-[#EF4444]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={creating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6D5AE6] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#5b48d6] disabled:opacity-60"
            >
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{creating ? "Creating..." : "Create & Generate Invite"}</span>
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-[#64748B]">
              Share this invitation link with participants:
            </p>
            <div className="flex items-center gap-2 rounded-lg border border-[#E8EAF2] bg-[#F8FAFC] p-2.5">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="w-full bg-transparent text-xs text-[#172033] outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#6D5AE6] shadow-xs ring-1 ring-[#E8EAF2] hover:bg-[#F8FAFC]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <button
              type="button"
              onClick={handleJoin}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6D5AE6] px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-[#5b48d6]"
            >
              <span>Join Meeting</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
