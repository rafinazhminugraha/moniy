import { useId, type ReactNode } from "react";
import "./Field.css";
import "./SelectField.css";

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<Option<T>>;
  onChange: (value: T) => void;
  /** Visible line under the menu. */
  help?: ReactNode;
}

/** A native menu: phones open their own picker, and it works with every screen reader. */
export function SelectField<T extends string>({ label, value, options, onChange, help }: Props<T>) {
  const id = useId();
  const helpId = `${id}-help`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="select-box">
        <select
          id={id}
          value={value}
          aria-describedby={help ? helpId : undefined}
          onChange={(e) => onChange(e.target.value as T)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {help && (
        <p id={helpId} className="field-help">
          {help}
        </p>
      )}
    </div>
  );
}
