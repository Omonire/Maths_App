"use client";

import { useEffect, useState } from "react";

interface Props {
  recognisedText: string;
  imagePreview: string | null;
  busy: boolean;
  onConfirm: (question: string) => void;
  onBack: () => void;
}

export default function ConfirmQuestion({
  recognisedText,
  imagePreview,
  busy,
  onConfirm,
  onBack,
}: Props) {
  const [value, setValue] = useState(recognisedText);

  useEffect(() => {
    setValue(recognisedText);
  }, [recognisedText]);

  const canConfirm = value.trim().length > 0 && !busy;

  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Confirm the question</h2>
        <span className="badge">Step 1 of 2</span>
      </div>

      <p className="muted small" style={{ margin: 0 }}>
        We must solve the <em>right</em> question. Edit anything OCR got wrong,
        then continue.
      </p>

      {imagePreview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="preview" src={imagePreview} alt="Original question" />
      )}

      <label className="small muted" htmlFor="recognised">
        Recognised question (editable)
      </label>
      <textarea
        id="recognised"
        rows={5}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Recognised text will appear here…"
        disabled={busy}
      />

      {!value.trim() && (
        <div className="alert warning small">
          Nothing recognised. Type the question manually below or try a clearer
          photo.
        </div>
      )}

      <div className="row">
        <button type="button" className="btn secondary" onClick={onBack} disabled={busy}>
          Back
        </button>
        <button
          type="button"
          className="btn"
          disabled={!canConfirm}
          onClick={() => onConfirm(value.trim())}
        >
          {busy ? (
            <>
              <span className="spinner" /> Solving…
            </>
          ) : (
            "Looks correct — teach me"
          )}
        </button>
      </div>
    </div>
  );
}
