"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { SalesRow } from "@/lib/sales";

type ChatMessage = { role: "user" | "assistant"; content: string };

const EXAMPLES = [
  "Which region performed best?",
  "Are we above target overall?",
  "What was the best month?",
];

export function ChatWidget({
  rows,
  region,
}: {
  rows: SalesRow[];
  region: string;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the latest exchange in view.
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading, open]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || loading) return;

    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The currently filtered dataset is the model's only context.
        body: JSON.stringify({ message: question, region, data: rows }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(body?.error ?? `Request failed (${res.status})`);
      }
      setMessages((m) => [...m, { role: "assistant", content: body.answer }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: `Sorry, I couldn't answer that. ${
            e instanceof Error ? e.message : "Unknown error."
          }`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  return (
    <>
      {/* Toggle button with a subtle breathing glow while closed */}
      <div className="fixed bottom-6 right-6 z-50">
        {!open && (
          <span
            aria-hidden
            className="absolute -inset-1.5 animate-pulse rounded-full bg-cyan-400/35 blur-md"
            style={{ animationDuration: "2.5s" }}
          />
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Close chat" : "Open chat"}
          aria-expanded={open}
          className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-zinc-900/80 text-zinc-100 shadow-[0_0_24px_rgba(34,211,238,0.45)] backdrop-blur-xl transition-all hover:scale-105 hover:shadow-[0_0_36px_rgba(34,211,238,0.7)]"
        >
        {open ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-6 w-6">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm3.75 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm3.75 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z"
            />
          </svg>
        )}
        </button>
      </div>

      {/* Chat panel (kept mounted for smooth transitions) */}
      <div
        className={`fixed bottom-24 right-6 z-50 flex h-[32rem] max-h-[70vh] w-[92vw] max-w-sm flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/75 shadow-2xl shadow-black/50 backdrop-blur-xl transition-all duration-200 ${
          open
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-4 scale-95 opacity-0"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-zinc-50">AI Assistant</p>
            <p className="text-xs text-zinc-500">
              Context: {region} · {rows.length} rows
            </p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            Kimi
          </span>
        </div>

        {/* Message history */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 && !loading ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <p className="text-sm text-zinc-400">
                Ask anything about the {region === "All" ? "dashboard" : region}{" "}
                data.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {EXAMPLES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-cyan-400/50 hover:text-zinc-100"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "ml-auto border border-cyan-400/30 bg-cyan-400/15 text-zinc-50"
                      : "border border-white/10 bg-white/5 text-zinc-200"
                  }`}
                >
                  {m.content}
                </div>
              ))}
              {loading && (
                <div className="flex max-w-[85%] items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-zinc-400">
                  Kimi is thinking
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400" />
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={onSubmit}
          className="flex items-center gap-2 border-t border-white/10 p-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about the data…"
            aria-label="Chat message"
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-cyan-400/60"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400 text-zinc-950 transition-colors hover:bg-cyan-300 disabled:opacity-40"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 12 3.27 3.126a59.768 59.768 0 0 1 17.46 8.874 59.768 59.768 0 0 1-17.46 8.874L6 12Zm0 0h7.5"
              />
            </svg>
          </button>
        </form>
      </div>
    </>
  );
}
