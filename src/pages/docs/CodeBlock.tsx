export function CodeBlock({ children, title }: { children: string; title?: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#080D11]">
      {title && <p className="border-b border-white/10 px-4 py-2 text-[11px] uppercase tracking-wide text-[#8A969D]">{title}</p>}
      <pre className="scroll-thin overflow-x-auto p-4 text-xs leading-relaxed text-[#D4E2E8]"><code>{children}</code></pre>
    </div>
  );
}
