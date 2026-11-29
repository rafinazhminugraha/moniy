import { useEffect, useRef, useState } from "react";
import "./NumberBox.css";

export interface NumberBoxProps {
  value: number;
  onChange: (value: number) => void;
  /** Text shown in the box, without the unit ("24", "6.2"). */
  format: (value: number) => string;
  /** Reads what was typed; NaN when it is not understood. */
  parse: (text: string) => number;
  /** Whether a parsed value is in range. */
  isValid: (value: number) => boolean;
  /** Unit shown after the number ("B", "%", "yrs"). */
  unit: string;
  inputMode: "decimal" | "numeric";
  /** Id for the input, so a <label htmlFor> can point at it. */
  id?: string;
  labelledBy: string;
  describedBy?: string;
  disabled?: boolean;
  /** Set by the field when a typed value was rejected; the field shows the message. */
  rejected: boolean;
  onRejectedChange: (rejected: boolean) => void;
  wide?: boolean;
}

/**
 * A box to type an exact number; the unit stays next to it, so only the number is typed.
 * Valid values apply while typing; Enter or leaving the box settles the value, Escape restores
 * the one from before, and anything unreadable or out of range is undone (the field then shows
 * why).
 */
export function NumberBox({
  value,
  onChange,
  format,
  parse,
  isValid,
  unit,
  inputMode,
  id,
  labelledBy,
  describedBy,
  disabled,
  rejected,
  onRejectedChange,
  wide,
}: NumberBoxProps) {
  const display = format(value);
  const [draft, setDraft] = useState<string | null>(null);
  // The text and exact value when editing began: unchanged text keeps the exact value
  // (the box may show a rounded "24.568" for 24,567,890,123), and Escape or a rejected entry restores it.
  const start = useRef({ text: "", value });
  const cancelled = useRef(false);
  const selectOnRelease = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!rejected) return;
    const timer = window.setTimeout(() => onRejectedChange(false), 3000);
    return () => window.clearTimeout(timer);
  }, [rejected, onRejectedChange]);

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
      onRejectedChange(true);
    } else {
      onChange(next);
    }
  };

  return (
    // Clicking anywhere in the box, the unit included, focuses the input.
    <div
      className={`number-box${wide ? " wide" : ""}${rejected ? " rejected" : ""}${disabled ? " disabled" : ""}`}
      onPointerDown={(e) => {
        if (!disabled && e.target !== inputRef.current) {
          e.preventDefault();
          inputRef.current?.focus();
        }
      }}
    >
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode={inputMode}
        enterKeyHint="done"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        disabled={disabled}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-invalid={rejected || undefined}
        value={draft ?? display}
        onFocus={(e) => {
          start.current = { text: display, value };
          setDraft(display);
          onRejectedChange(false);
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
          onRejectedChange(false);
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
  );
}
