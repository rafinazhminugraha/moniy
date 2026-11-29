import { useEffect, useState } from "react";

/**
 * Tells screen readers the result once input settles, instead of reading the whole result
 * on every slider step.
 */
export function LiveStatus({ text, delay = 700 }: { text: string; delay?: number }) {
  const [spoken, setSpoken] = useState(text);
  useEffect(() => {
    const timer = window.setTimeout(() => setSpoken(text), delay);
    return () => window.clearTimeout(timer);
  }, [text, delay]);
  return (
    <p className="visually-hidden" role="status" aria-live="polite">
      {spoken}
    </p>
  );
}
