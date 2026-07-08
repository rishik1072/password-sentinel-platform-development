import Link from "next/link";
import { ArrowUpRight, ShieldHalf } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { LandingHero } from "@/components/marketing/landing-hero";
import { LandingStats } from "@/components/marketing/landing-stats";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#090909]">
      <header className="sticky top-0 z-40 border-b border-[#2A2A2A] bg-[#090909]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldHalf size={22} className="text-[#D4FF3F]" />
            <span className="text-sm font-semibold tracking-tight">Password Sentinel</span>
          </div>
          <nav className="hidden items-center gap-6 text-sm text-[#BDBDBD] md:flex">
            <Link href="/strength" className="hover:text-[#F5F5F5]">Strength Engine</Link>
            <Link href="/breach-intelligence" className="hover:text-[#F5F5F5]">Breach Intel</Link>
            <Link href="/hash-lab" className="hover:text-[#F5F5F5]">Hash Lab</Link>
            <Link href="/vault" className="hover:text-[#F5F5F5]">Vault</Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-[#BDBDBD] hover:text-[#F5F5F5]">Sign in</Link>
            <Link
              href="/register"
              className="rounded-lg bg-[#D4FF3F] px-4 py-2 text-sm font-medium text-[#090909] transition-colors hover:bg-[#c2eb32]"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <LandingHero />
      <LandingStats />

      {/* Module grid */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#D4FF3F]">Platform Modules</p>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Twelve integrated security modules</h2>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group relative overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#151515] p-6 transition-all hover:-translate-y-0.5 hover:border-[#3A3A3A] hover:shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#1C1C1C] text-[#D4FF3F]">
                  <Icon size={19} />
                </div>
                <h3 className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-[#F5F5F5]">
                  {item.label}
                  <ArrowUpRight size={14} className="text-[#808080] opacity-0 transition-opacity group-hover:opacity-100" />
                </h3>
                <p className="text-xs leading-relaxed text-[#BDBDBD]">{item.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Trust / footer CTA */}
      <section className="border-t border-[#2A2A2A] bg-[#0c0c0c]">
        <div className="mx-auto max-w-7xl px-6 py-16 text-center">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Built on real cryptography, not vibes.</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#BDBDBD]">
            zxcvbn-grade pattern analysis, k-anonymity HIBP breach checks, AES-256-GCM at rest, Argon2id/bcrypt/PBKDF2
            hashing, and JWT + rotating refresh tokens over secure cookies. Every number on this platform is computed,
            never fabricated.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/strength" className="rounded-lg bg-[#D4FF3F] px-5 py-2.5 text-sm font-medium text-[#090909] hover:bg-[#c2eb32]">
              Analyze a password
            </Link>
            <Link href="/register" className="rounded-lg border border-[#2A2A2A] px-5 py-2.5 text-sm font-medium text-[#F5F5F5] hover:border-[#3A3A3A]">
              Create free account
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#2A2A2A] px-6 py-8 text-center text-xs text-[#6b6b6b]">
        Password Sentinel is an educational security intelligence platform. Attack simulations are illustrative only
        and never target real systems. © {new Date().getFullYear()} Password Sentinel.
      </footer>
    </div>
  );
}
