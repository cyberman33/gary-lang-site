import { highlightGary } from "@/lib/gary/highlight";

function Dots() {
  return (
    <span className="flex items-center gap-1.5" aria-hidden="true">
      <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
    </span>
  );
}

export function CodeBlock({
  code,
  title,
  lineNumbers = true,
  className = "",
}: {
  code: string;
  title?: string;
  lineNumbers?: boolean;
  className?: string;
}) {
  const html = highlightGary(code);
  const lines = code.split("\n").length;
  return (
    <div className={`contain-inline-size overflow-hidden rounded-xl border border-line bg-code ${className}`}>
      {title && (
        <div className="flex items-center gap-3 border-b border-line bg-white/[0.02] px-4 py-2.5">
          <Dots />
          <span className="font-mono text-xs text-mist">{title}</span>
        </div>
      )}
      <div className="flex overflow-x-auto thin-scroll">
        {lineNumbers && (
          <div
            aria-hidden="true"
            className="select-none border-r border-line/60 px-3 py-4 text-right font-mono text-[13px] leading-6 text-white/20"
          >
            {Array.from({ length: lines }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
        )}
        <pre className="min-w-0 flex-1 px-4 py-4 font-mono text-[13px] leading-6 text-paper/90">
          <code dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
      </div>
    </div>
  );
}

export { Dots };
