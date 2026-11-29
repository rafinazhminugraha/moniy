import { useId, type ReactNode } from "react";
import "./ViewToggle.css";

export interface ViewOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  options: ReadonlyArray<ViewOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Keep the label for screen readers only. */
  hideLabel?: boolean;
  /** Visible line under the control. */
  help?: ReactNode;
  compact?: boolean;
}

/** Segmented control built from toggle buttons (aria-pressed). */
export function ViewToggle<T extends string>({ label, options, value, onChange, hideLabel, help, compact }: Props<T>) {
  const labelId = useId();
  const helpId = useId();
  return (
    <div className={compact ? "segmented-field compact" : "segmented-field"}>
      <div className={hideLabel ? "visually-hidden" : "section-label"} id={labelId}>
        {label}
      </div>
      <div
        className="segmented"
        role="group"
        aria-labelledby={labelId}
        aria-describedby={help ? helpId : undefined}
      >
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
      {help && (
        <p id={helpId} className="field-help">
          {help}
        </p>
      )}
    </div>
  );
}
