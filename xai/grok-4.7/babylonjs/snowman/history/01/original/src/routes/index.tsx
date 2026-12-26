import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SnowmanScene } from "@/components/snowman-scene";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const [waving, setWaving] = useState(false);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#9ec6e6]">
      <SnowmanScene waving={waving} />
      <header className="pointer-events-none absolute inset-x-0 top-0 p-4 sm:p-6">
        <p className="text-[11px] tracking-[0.22em] text-[#16324a]/70">BABYLON.JS SAMPLE</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#102433] sm:text-3xl">雪だるま</h1>
        <p className="mt-1 max-w-xs text-sm leading-relaxed text-[#16324a]/85">
          球を3つ重ねた体に、帽子・マフラー・人参の鼻。ドラッグで回せます。
        </p>
      </header>
      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
        <button
          type="button"
          onClick={() => setWaving((v) => !v)}
          className="min-h-11 rounded-full bg-[#1f3a5f] px-4 py-2 text-sm font-medium text-white"
        >
          {waving ? "手を下ろす" : "手を振る"}
        </button>
      </div>
    </main>
  );
}
