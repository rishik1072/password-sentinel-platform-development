const STATS = [
  { label: "Attack vectors modeled", value: "5" },
  { label: "Hash & KDF algorithms", value: "10" },
  { label: "Common passwords screened", value: "5,000+" },
  { label: "Diceware word corpus", value: "1,296" },
];

export function LandingStats() {
  return (
    <section className="border-b border-[#2A2A2A] bg-[#0c0c0c]">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-6 py-10 sm:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="text-center sm:text-left">
            <p className="mono text-2xl font-semibold text-[#F5F5F5] sm:text-3xl">{s.value}</p>
            <p className="mt-1 text-xs text-[#808080]">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
