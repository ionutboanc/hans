import { VoiceInterface } from "@/components/voice/VoiceInterface";

export default function Home() {
  return (
    <main className="relative flex h-dvh flex-col items-center justify-center overflow-hidden px-4 py-6">
      {/* Background grid + vignette */}
      <div className="hud-grid pointer-events-none absolute inset-0" aria-hidden />

      <span className="absolute top-4 right-5 font-mono text-[10px] uppercase tracking-[0.3em] text-white/30">
        Demo mode
      </span>

      <section className="relative flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-2">
        <VoiceInterface />
      </section>
    </main>
  );
}
