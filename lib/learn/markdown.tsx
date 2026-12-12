// Tiny markdown subset renderer for lesson bodies: headings (##, ###),
// paragraphs, `-` bullet lists, fenced ``` code blocks (Gary-highlighted),
// inline `code` and **bold**. Anything else renders as plain text — the
// curriculum is authored to stay inside this subset (AUTHORING.md).

import type { ReactNode } from "react";
import { highlightGary } from "@/lib/gary/highlight";

function inline(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      nodes.push(
        <code
          key={`${keyBase}-${k++}`}
          className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.85em] text-gary-300"
        >
          {m[1]}
        </code>,
      );
    } else {
      nodes.push(<strong key={`${keyBase}-${k++}`}>{m[2]}</strong>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function CodeFence({ code, key }: { code: string; key?: string }) {
  const html = highlightGary(code);
  return (
    <pre
      key={key}
      className="thin-scroll my-4 overflow-x-auto rounded-xl border border-line bg-code px-4 py-3 font-mono text-[13px] leading-6 text-paper/90"
    >
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  );
}

export function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];

  let para: string[] = [];
  let list: string[] = [];
  let code: string[] | null = null;
  let k = 0;

  const flushPara = () => {
    if (para.length) {
      blocks.push(
        <p key={`p-${k++}`} className="my-3 leading-relaxed text-mist">
          {inline(para.join(" "), `p${k}`)}
        </p>,
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul-${k++}`} className="my-3 list-disc space-y-1.5 pl-5 text-mist">
          {list.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {inline(item, `li${k}-${i}`)}
            </li>
          ))}
        </ul>,
      );
      list = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();

    if (code !== null) {
      if (line.trim() === "```") {
        blocks.push(<CodeFence key={`code-${k++}`} code={code.join("\n")} />);
        code = null;
      } else {
        code.push(raw);
      }
      continue;
    }
    if (line.trim().startsWith("```")) {
      flushPara();
      flushList();
      code = [];
      continue;
    }
    if (line.startsWith("### ")) {
      flushPara();
      flushList();
      blocks.push(
        <h4 key={`h4-${k++}`} className="mt-6 text-lg font-semibold text-paper">
          {inline(line.slice(4), `h4-${k}`)}
        </h4>,
      );
      continue;
    }
    if (line.startsWith("## ")) {
      flushPara();
      flushList();
      blocks.push(
        <h3 key={`h3-${k++}`} className="mt-2 text-2xl font-bold tracking-tight text-paper">
          {inline(line.slice(3), `h3-${k}`)}
        </h3>,
      );
      continue;
    }
    if (line.startsWith("- ")) {
      flushPara();
      list.push(line.slice(2));
      continue;
    }
    if (line.trim() === "") {
      flushPara();
      flushList();
      continue;
    }
    flushList();
    para.push(line.trim());
  }
  // unterminated fence or trailing paragraph
  if (code !== null) blocks.push(<CodeFence key={`code-${k++}`} code={code.join("\n")} />);
  flushPara();
  flushList();

  return <div>{blocks}</div>;
}
