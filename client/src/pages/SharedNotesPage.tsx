import { Link, useParams } from "react-router-dom";
import { ArrowLeft, FileText } from "lucide-react";

export default function SharedNotesPage() {
  const { token } = useParams<{ token: string }>();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
      <div className="w-full max-w-lg rounded-xl border border-[#E8EAF2] bg-[#FFFFFF] p-8 text-center shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#E8EAF2] bg-[#6D5AE6]/10 text-[#6D5AE6]">
          <FileText className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-[#172033]">
          Shared Meeting Notes
        </h1>
        <p className="mt-1 text-xs text-[#64748B]">Token: {token}</p>
        <Link
          to="/dashboard"
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-[#E8EAF2] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#172033] hover:bg-[#F8FAFC]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Vinxa
        </Link>
      </div>
    </div>
  );
}
