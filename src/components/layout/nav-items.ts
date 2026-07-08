import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  ShieldCheck,
  Sigma,
  FlaskConical,
  Radar,
  Boxes,
  ClipboardCheck,
  BotMessageSquare,
  KeyRound,
  Fingerprint,
  Wand2,
  FileText,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
  requiresAuth?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, description: "Security posture overview", requiresAuth: true },
  { label: "Strength Engine", href: "/strength", icon: ShieldCheck, description: "0-100 password risk scoring" },
  { label: "Entropy Calculator", href: "/entropy", icon: Sigma, description: "Bits of entropy & crack estimates" },
  { label: "Hash Laboratory", href: "/hash-lab", icon: FlaskConical, description: "MD5 → Argon2id comparisons" },
  { label: "Breach Intelligence", href: "/breach-intelligence", icon: Radar, description: "HIBP k-anonymity lookups" },
  { label: "Attack Simulator", href: "/attack-simulator", icon: Boxes, description: "Rainbow table & dictionary demos" },
  { label: "Policy Auditor", href: "/policy-auditor", icon: ClipboardCheck, description: "Bulk NIST / OWASP compliance" },
  { label: "AI Security Advisor", href: "/advisor", icon: BotMessageSquare, description: "Plain-language guidance" },
  { label: "Vault (Demo)", href: "/vault", icon: KeyRound, description: "Encrypted credential sandbox", requiresAuth: true },
  { label: "MFA Learning Center", href: "/mfa-center", icon: Fingerprint, description: "Passkeys, FIDO2, TOTP demos" },
  { label: "Password Generator", href: "/generator", icon: Wand2, description: "Random, diceware & PIN modes" },
  { label: "Reports", href: "/reports", icon: FileText, description: "Export PDF / CSV / JSON", requiresAuth: true },
];
