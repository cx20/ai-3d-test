import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CatScene, type Coat } from "@/components/cat-scene";

export const Route = createFileRoute("/")({ component: Home });

const COATS: { id: Coat; label: string; swatch: string }[] = [
  { id: "ginger", label: "茶トラ", swatch: "#db7a38" },
  { id: "gray", label: "グレー", swatch: "#8c8c94" },
  { id: "calico", label: "三毛", swatch: "#efe6d4" },
  { id: "black", label: "黒", swatch: "#1f1c1e" },
];

function Home() {
  const [coat, setCoat] = useState<Coat>("ginger");
  const [sleeping, setSleeping] = useState(false);
  const [spinning, setSpinning] = useState(false);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#1c1814]">
      <CatScene coat={coat} sleeping={sleeping} spinning={spinning} />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-6">
        <div>
          <p className="text-[11px] tracking-[0.22em] text-[#e8d7b8]/70">BABYLON.JS SAMPLE</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#f7efe2] sm:text-3xl">ねこ工房</h1>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-[#e8d7b8]/80">
            球・円柱だけで組み立てた猫。ドラッグで回して、ホイールやピンチで近づけます。
          </p>
        </div>
      </header>

      <section className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div className="flex flex-wrap gap-2">
          {COATS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCoat(c.id)}
              className={`flex min-h-11 items-center gap-2 rounded-full border px-3 py-2 text-sm ${
                coat === c.id
                  ? "border-[#f4ead6] bg-[#f4ead6] text-[#2a241f]"
                  : "border-white/15 bg-black/40 text-[#f4ead6] backdrop-blur"
              }`}
            >
              <span className="h-3.5 w-3.5 rounded-full border border-black/20" style={{ background: c.swatch }} />
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSleeping((v) => !v)}
            className="min-h-11 rounded-full bg-[#e07a3d] px-4 py-2 text-sm font-medium text-[#2a160c]"
          >
            {sleeping ? "起きる" : "お昼寝"}
          </button>
          <button
            type="button"
            onClick={() => setSpinning((v) => !v)}
            className="min-h-11 rounded-full border border-white/20 bg-black/40 px-4 py-2 text-sm text-[#f4ead6] backdrop-blur"
          >
            {spinning ? "回転ストップ" : "くるくる"}
          </button>
        </div>
      </section>
    </main>
  );
}
