"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Lock, ShieldCheck, Radar } from "lucide-react";

export function LandingHero() {
  return (
    <section className="relative overflow-hidden border-b border-[#2A2A2A] bg-grid">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#090909]/60 to-[#090909]" />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 py-24 lg:grid-cols-2 lg:py-32">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#2A2A2A] bg-[#151515] px-3 py-1.5 text-xs text-[#BDBDBD]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16C784]" />
            Live k-anonymity breach checks · zero plaintext storage
          </div>
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-[#F5F5F5] sm:text-5xl lg:text-[3.4rem]">
            Enterprise Password Security<br />Intelligence Platform
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#BDBDBD]">
            Password Sentinel gives security teams and individuals a single console to score password strength,
            model entropy and crack time, run safe attack simulations, audit bulk credential exports, and educate
            users — all without ever storing a plaintext password.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/strength"
              className="rounded-lg bg-[#D4FF3F] px-5 py-3 text-sm font-medium text-[#090909] transition-transform hover:-translate-y-0.5 hover:bg-[#c2eb32]"
            >
              Run a free analysis
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg border border-[#2A2A2A] px-5 py-3 text-sm font-medium text-[#F5F5F5] transition-colors hover:border-[#3A3A3A]"
            >
              View the dashboard
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs text-[#808080]">
            <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-[#D4FF3F]" /> OWASP ASVS aligned</span>
            <span className="flex items-center gap-1.5"><Lock size={14} className="text-[#D4FF3F]" /> AES-256-GCM vault</span>
            <span className="flex items-center gap-1.5"><Radar size={14} className="text-[#D4FF3F]" /> HIBP integrated</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
          className="relative"
        >
          <div className="overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#0d0d0d] shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
            <div className="flex items-center gap-1.5 border-b border-[#2A2A2A] bg-[#111111] px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#16C784]/70" />
              <span className="ml-3 mono text-[11px] text-[#808080]">sentinel@analysis:~</span>
            </div>
            <div className="mono space-y-2.5 p-6 text-[12.5px] leading-relaxed">
              <p className="text-[#808080]">$ sentinel analyze --password &quot;•••••••••••••&quot;</p>
              <p className="text-[#16C784]">✓ score: 88/100 — Very Strong</p>
              <p className="text-[#BDBDBD]">entropy: 97.4 bits (effective)</p>
              <p className="text-[#BDBDBD]">offline_fast_hash: 4.1M years</p>
              <p className="text-[#F59E0B]">⚠ pattern: none detected</p>
              <p className="text-[#00C2A8]">hibp: 0 exposures found</p>
              <p className="text-[#808080]">$ sentinel hash --algo argon2id</p>
              <p className="break-all text-[#D4FF3F]">$argon2id$v=19$m=19456,t=3,p=1$8f2c...e91a</p>
              <p className="flex items-center gap-1 text-[#808080]">
                <span className="inline-block h-3.5 w-1.5 animate-pulse bg-[#D4FF3F]" /> awaiting next command
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
