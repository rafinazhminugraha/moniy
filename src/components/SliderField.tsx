import { useEffect, useId, useRef, useState } from "react";
import "./SliderField.css";

interface SliderScale {
  min: number;
  max: number;
  step: number;
  /** Maps a value to a slider position when the slider is not linear (e.g. a log scale). */
  toPosition?: (value: number) => number;
  fromPosition?: (position: number) => number;
}

interface Props {
  label: string;
  value: number;
  onChange: (value: number) => void;
  slider: SliderScale;
  /** Text shown in the typed box, without the unit ("24", "6.2"). */
  format: (value: number) => string;
  /** Reads what was typed; NaN when it is not understood. */
  parse: (text: string) => number;
  /** Whether a parsed value is in range. */
  isValid: (value: number) => boolean;
  /** Unit shown after the box ("B", "%", "yrs"). */
  unit: string;
  /** Spoken value of the slider ("Rp 24,000,000,000"). */
  valueText: string;
  /** Read by screen readers when the box gets focus. */
  hint: string;
  /** Shown under the field when a typed value is rejected. */
  invalidMessage: string;
  inputMode: "decimal" | "numeric";
}

/**
 * A labelled slider with a box to type the exact number. The unit stays next to the box, so only
 * the number is typed. Valid values apply while typing; Enter or leaving the box settles the value,
 * Escape restores the one from before, and anything unreadable or out of range is undone with a
 * message under the field.
 */
export function SliderField({
  label,
  value,
  onChange,
  slider,
  format,
  parse,
  isValid,
  unit,
  valueText,
  hint,
  invalidMessage,
  inputMode,
}: Props) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  const position = slider.toPosition ? slider.toPosition(value) : value;
  const fill = slider.max > slider.min ? ((position - slider.min) / (slider.max - slider.min)) * 100 : 0;

  const display = format(value);
  const [draft, setDraft] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);
  // The text and exact value when editing began: unchanged text keeps the exact value
  // (the box may show a rounded "24.568" for 24,567,890,123), and Escape or a rejected entry restores it.
  const start = useRef({ text: "", value });
  const cancelled = useRef(false);
  const selectOnRelease = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!rejected) return;
    const timer = window.setTimeout(() => setRejected(false), 3000);
    return () => window.clearTimeout(timer);
  }, [rejected]);

  /** The value a text stands for, or NaN when it is unreadable or out of range. */
  const read = (text: string): number => {
    if (text.trim() === start.current.text) return start.current.value;
    const parsed = parse(text);
    return Number.isFinite(parsed) && isValid(parsed) ? parsed : NaN;
  };

  const settle = () => {
    const text = draft;
    setDraft(null);
    if (text === null) return;
    if (cancelled.current) {
      cancelled.current = false;
      onChange(start.current.value);
      return;
    }
    const next = read(text);
    if (Number.isNaN(next)) {
      onChange(start.current.value);
      setRejected(true);
    } else {
      onChange(next);
    }
  };

  return (
    <div className="field">
      <label id={labelId} htmlFor={id}>
        {label}
      </label>
      <div className="field-line">
        <input
          id={id}
          type="range"
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={position}
          aria-valuetext={valueText}
          style={{ "--fill": `${fill}%` } as React.CSSProperties}
          onChange={(e) => {
            const pos = Number(e.target.value);
            onChange(slider.fromPosition ? slider.fromPosition(pos) : pos);
          }}
        />
        {/* Clicking anywhere in the box, the unit included, focuses the input. */}
        <div
          className={`number-box${rejected ? " rejected" : ""}`}
          onPointerDown={(e) => {
            if (e.target !== inputRef.current) {
              e.preventDefault();
              inputRef.current?.focus();
            }
          }}
        >
          <input
            ref={inputRef}
            type="text"
            inputMode={inputMode}
            enterKeyHint="done"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-labelledby={labelId}
            aria-describedby={rejected ? `${errorId} ${hintId}` : hintId}
            aria-invalid={rejected || undefined}
            value={draft ?? display}
            onFocus={(e) => {
              start.current = { text: display, value };
              setDraft(display);
              setRejected(false);
              // Select right away (never later, or the first typed key would be selected and lost),
              // so typing replaces the number; setSelectionRange also works on iOS.
              e.currentTarget.setSelectionRange(0, e.currentTarget.value.length);
              selectOnRelease.current = true;
            }}
            onMouseUp={(e) => {
              // The click that focused the box would otherwise drop the selection on release.
              if (selectOnRelease.current) e.preventDefault();
              selectOnRelease.current = false;
            }}
            onChange={(e) => {
              const text = e.target.value;
              setDraft(text);
              setRejected(false);
              const next = read(text);
              if (!Number.isNaN(next)) onChange(next);
            }}
            onBlur={() => {
              selectOnRelease.current = false;
              settle();
            }}
            onKeyDown={(e) => {
              selectOnRelease.current = false;
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                cancelled.current = true;
                e.currentTarget.blur();
              }
            }}
          />
          <span className="number-unit" aria-hidden="true">
            {unit}
          </span>
        </div>
      </div>
      <span id={hintId} className="visually-hidden">
        {hint}
      </span>
      {rejected && (
        <p id={errorId} className="field-error" role="alert">
          {invalidMessage}
        </p>
      )}
    </div>
  );
}
