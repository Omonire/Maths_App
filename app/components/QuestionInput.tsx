"use client";

import { useCallback, useRef, useState } from "react";
import type { Level } from "@/lib/types";

interface Props {
  level: Level;
  onLevelChange: (level: Level) => void;
  onSubmit: (input: { kind: "text"; text: string } | { kind: "image"; file: File }) => void;
  busy: boolean;
}

export default function QuestionInput({ level, onLevelChange, onSubmit, busy }: Props) {
  const [mode, setMode] = useState<"text" | "image">("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickFile = useCallback((f: File | null | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      alert("Please choose an image file (JPG, PNG, etc.).");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      alert("Image too large (max 8 MB).");
      return;
    }
    setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(String(reader.result));
    reader.readAsDataURL(f);
  }, []);

  const submit = () => {
    if (busy) return;
    if (mode === "text") {
      const t = text.trim();
      if (!t) return;
      onSubmit({ kind: "text", text: t });
      return;
    }
    if (!file) return;
    onSubmit({ kind: "image", file });
  };

  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>New question</h2>
        <div className="toggle" aria-label="Explanation level">
          <button
            type="button"
            className={level === "beginner" ? "active" : ""}
            onClick={() => onLevelChange("beginner")}
          >
            Beginner
          </button>
          <button
            type="button"
            className={level === "advanced" ? "active" : ""}
            onClick={() => onLevelChange("advanced")}
          >
            Advanced
          </button>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "text"}
          className={`tab ${mode === "text" ? "active" : ""}`}
          onClick={() => setMode("text")}
        >
          <strong>Type or paste</strong>
          <span>Fastest and most reliable</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "image"}
          className={`tab ${mode === "image" ? "active" : ""}`}
          onClick={() => setMode("image")}
        >
          <strong>Photo / handwriting</strong>
          <span>OCR — confirm what we read</span>
        </button>
      </div>

      {mode === "text" ? (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          placeholder={"Type or paste a maths question, e.g.\nSolve 2x + 5 = 17"}
          disabled={busy}
        />
      ) : (
        <div className="stack">
          <div
            className={`dropzone ${drag ? "dragover" : ""}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              pickFile(e.dataTransfer.files?.[0]);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") fileRef.current?.click();
            }}
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="preview" src={preview} alt="Question preview" />
            ) : (
              <div>
                <strong>Tap to photograph or upload</strong>
                <p className="muted small" style={{ margin: "0.5rem 0 0" }}>
                  Printed or handwritten maths · JPG/PNG up to 8 MB
                </p>
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            className="hidden-input"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          {file && (
            <div className="row">
              <span className="badge">{file.name}</span>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
              >
                Remove
              </button>
            </div>
          )}
          <div className="alert warning small">
            Handwriting can be misread. You&apos;ll confirm the recognised question
            before anything is solved.
          </div>
        </div>
      )}

      <div className="row">
        <button
          type="button"
          className="btn"
          onClick={submit}
          disabled={
            busy ||
            (mode === "text" ? !text.trim() : !file)
          }
        >
          {busy ? (
            <>
              <span className="spinner" /> Working…
            </>
          ) : mode === "text" ? (
            "Read my question"
          ) : (
            "Read image"
          )}
        </button>
        <span className="muted small">
          Level: <strong>{level}</strong>
        </span>
      </div>
    </div>
  );
}
