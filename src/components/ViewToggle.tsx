import { useId } from "react";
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
}

/** Segmented control built from toggle buttons (aria-pressed). */
export function ViewToggle<T extends string>({ label, options, value, onChange }: Props<T>) {
  const labelId = useId();
  return (
    <div>
      <div className="section-label" id={labelId}>
        {label}
      </div>
      <div className="segmented" role="group" aria-labelledby={labelId}>
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
