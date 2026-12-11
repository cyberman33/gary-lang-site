"use client";

import { useState } from "react";
import { CodeBlock } from "./CodeBlock";
import { EXAMPLES, STRUCT_EXAMPLE, type GaryExample } from "@/lib/gary/examples";

const TABS: GaryExample[] = [...EXAMPLES, STRUCT_EXAMPLE];

export function TourTabs() {
  const [active, setActive] = useState(0);
  const ex = TABS[active];
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {TABS.map((t, i) => (
          <button
            key={t.file}
            onClick={() => setActive(i)}
            className={`rounded-lg border px-3 py-1.5 font-mono text-sm transition-colors ${
              i === active
                ? "border-gary-500/40 bg-gary-500/15 text-gary-300"
                : "border-line text-mist hover:border-white/20 hover:text-paper"
            }`}
          >
            {t.file}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-mist">{ex.blurb}</p>
      <CodeBlock code={ex.code} title={ex.file} className="mt-4" />
    </div>
  );
}
