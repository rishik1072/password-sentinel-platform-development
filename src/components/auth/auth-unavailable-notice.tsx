import { AUTH_UNAVAILABLE_MESSAGE } from "@/lib/auth/messages";

export function AuthUnavailableNotice({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3 py-2.5 text-sm text-[#F59E0B] ${className}`}
      role="status"
    >
      {AUTH_UNAVAILABLE_MESSAGE} You can still use all public security tools without an account.
    </div>
  );
}
