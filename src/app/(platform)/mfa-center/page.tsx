"use client";

import { Fingerprint, KeyRound, Shield, Smartphone } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const MFA_METHODS = [
  {
    id: "totp",
    icon: Smartphone,
    title: "TOTP (Time-based One-Time Password)",
    badge: "Widely deployed",
    description:
      "Apps like Google Authenticator or Authy generate 6-digit codes that rotate every 30 seconds. The shared secret is established via QR code during enrollment.",
    pros: ["Works offline", "No SMS interception risk", "Supported by most services"],
    cons: ["Secret can be phished if user enters it", "Device loss requires recovery codes"],
  },
  {
    id: "fido2",
    icon: KeyRound,
    title: "FIDO2 / WebAuthn Security Keys",
    badge: "Gold standard",
    description:
      "Hardware tokens (YubiKey, Titan) or platform authenticators use public-key cryptography. The private key never leaves the device and is bound to the origin.",
    pros: ["Phishing-resistant", "No shared secrets", "Fast tap-to-auth UX"],
    cons: ["Requires hardware or platform support", "Recovery planning needed"],
  },
  {
    id: "passkeys",
    icon: Fingerprint,
    title: "Passkeys (Synced FIDO credentials)",
    badge: "Modern default",
    description:
      "Passkeys are FIDO2 credentials synced via iCloud Keychain, Google Password Manager, or password managers. They combine the security of WebAuthn with cross-device availability.",
    pros: ["Phishing-resistant", "Biometric unlock", "Cross-device sync"],
    cons: ["Ecosystem lock-in considerations", "Recovery depends on platform account"],
  },
  {
    id: "sms",
    icon: Shield,
    title: "SMS / Email OTP",
    badge: "Legacy — avoid",
    description:
      "One-time codes delivered via SMS or email. Better than password alone, but vulnerable to SIM swapping, SS7 attacks, and email account compromise.",
    pros: ["Easy to implement", "Familiar to users"],
    cons: ["SIM swap attacks", "Not phishing-resistant", "Delivery delays"],
  },
];

export default function MfaCenterPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 10"
        title="MFA Learning Center"
        description="Educational overview of multi-factor authentication methods — how they work, threat models they defend against, and practical deployment guidance."
      />

      <div className="grid grid-cols-1 gap-6">
        {MFA_METHODS.map((method) => {
          const Icon = method.icon;
          return (
            <Card key={method.id}>
              <CardHeader>
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1C1C1C] text-[#D4FF3F]">
                    <Icon size={20} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>{method.title}</CardTitle>
                      <Badge tone={method.id === "sms" ? "warning" : method.id === "fido2" || method.id === "passkeys" ? "success" : "info"}>
                        {method.badge}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1">{method.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#16C784]">Advantages</p>
                    <ul className="space-y-1 text-sm text-[#BDBDBD]">
                      {method.pros.map((p) => (
                        <li key={p}>• {p}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#F59E0B]">Limitations</p>
                    <ul className="space-y-1 text-sm text-[#BDBDBD]">
                      {method.cons.map((c) => (
                        <li key={c}>• {c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recommendation hierarchy</CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-[#BDBDBD]">
          For new deployments: prefer <strong className="text-[#F5F5F5]">passkeys</strong> or{" "}
          <strong className="text-[#F5F5F5]">FIDO2 security keys</strong> as the primary second factor.
          Use <strong className="text-[#F5F5F5]">TOTP</strong> as a widely-compatible fallback.
          Avoid <strong className="text-[#F5F5F5]">SMS OTP</strong> for high-value accounts unless no alternative exists.
          Always provide recovery codes and document your account recovery process.
        </CardContent>
      </Card>
    </div>
  );
}
