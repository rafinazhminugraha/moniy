import { useEffect, useId, useRef, useState } from "react";
import { formatShort, parseAmount } from "../lib/format";

interface Props {
  value: number;
  /** Returns true when the parsed value is acceptable. */
  isValid: (value: number) => boolean;
  onCommit: (value: number) => void;
  /** Id of the visible label that names this field. */
  labelledBy: string;
  hint: string;
}

/**
 * Compact amount read-out ("24B") that becomes an editable field on focus.
 * Enter or blur commits, Escape cancels; rejected input flashes red and reverts.
 */
export function AmountInput({ value, isValid, onCommit, labelledBy, hint }: Props) {
  const hintId = useId();
  const display = formatShort(value, 2);
  const [draft, setDraft] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);
  const startRef = useRef("");
  const cancelRef = useRef(false);

  useEffect(() => {
    if (!rejected) return;
    const timer = window.setTimeout(() => setRejected(false), 1200);
    return () => window.clearTimeout(timer);
  }, [rejected]);

  const commit = () => {
    const text = draft;
    setDraft(null);
    if (cancelRef.current) {
      cancelRef.current = false;
      return;
    }
    // Unchanged text: keep the exact value (the short display may be rounded, e.g. "24.57B").
    if (text === null || text.trim() === startRef.current) return;
    const parsed = parseAmount(text);
    if (isValid(parsed)) onCommit(parsed);
    else setRejected(true);
  };

  return (
    <>
      <input
        className={`amount-input${rejected ? " rejected" : ""}`}
        type="text"
        inputMode="text"
        enterKeyHint="done"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-labelledby={labelledBy}
        aria-describedby={hintId}
        aria-invalid={rejected || undefined}
        title={hint}
        value={draft ?? display}
        onFocus={(e) => {
          startRef.current = display;
          setDraft(display);
          e.currentTarget.select();
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            cancelRef.current = true;
            e.currentTarget.blur();
          }
        }}
      />
      <span id={hintId} className="visually-hidden">
        {hint}
      </span>
    </>
  );
}
