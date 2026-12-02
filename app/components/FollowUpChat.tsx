"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage, Level, Solution } from "@/lib/types";
import { chatComplete } from "@/lib/puter";
import {
  followUpSystemPrompt,
  followUpUserPrompt,
} from "@/lib/tutor";

interface Props {
  question: string;
  solution: Solution;
  level: Level;
  chat: ChatMessage[];
  onChatChange: (chat: ChatMessage[]) => void;
}

export default function FollowUpChat({
  question,
  solution,
  level,
  chat,
  onChatChange,
}: Props) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat, busy]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || busy) return;

    const nextUser: ChatMessage = { role: "user", content: q };
    const history = [...chat, nextUser];
    onChatChange(history);
    setInput("");
    setError("");
    setBusy(true);

    try {
      const system = followUpSystemPrompt(level);
      const user = followUpUserPrompt(
        question,
        solution,
        q,
        history.slice(0, -1).map((m) => ({ role: m.role, content: m.content }))
      );

      const reply = await chatComplete([
        { role: "system", content: system },
        { role: "user", content: user },
      ]);

      onChatChange([...history, { role: "assistant", content: reply.trim() }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Follow-up failed.");
      // Keep the user message so they can retry
      onChatChange(history);
      setInput(q);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Ask about this solution</h2>
        <span className="badge">Step 2 of 2</span>
      </div>

      {chat.length === 0 && (
        <p className="muted small" style={{ margin: 0 }}>
          Stuck on a step? Ask things like{" "}
          <em>“Why did we divide both sides?”</em> or{" "}
          <em>“Explain step 2 more slowly.”</em>
        </p>
      )}

      <div className="chat-log" aria-live="polite">
        {chat.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.content}
          </div>
        ))}
        {busy && (
          <div className="bubble assistant">
            <span className="spinner" /> Thinking…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && <div className="alert error small">{error}</div>}

      <form className="chat-form" onSubmit={send}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a follow-up question…"
          disabled={busy}
          aria-label="Follow-up question"
        />
        <button type="submit" className="btn" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
