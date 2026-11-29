import { useId, useState, type ReactNode } from "react";
import { NumberBox } from "./NumberBox";
import type { TypedNumber } from "./SliderField";
import "./Field.css";

interface Props extends TypedNumber {
  label: string;
  value: number;
  onChange: (value: number) => void;
  /** Visible line under the field. */
  help?: ReactNode;
  disabled?: boolean;
}

/** A labelled box to type a number, without a slider. */
export function NumberField({ label, value, onChange, help, disabled, ...typed }: Props) {
  const id = useId();
  const inputId = `${id}-input`;
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const [rejected, setRejected] = useState(false);
  const describedBy = [rejected && errorId, help && helpId, hintId].filter(Boolean).join(" ");

  return (
    <div className="field">
      <label id={labelId} htmlFor={inputId}>
        {label}
      </label>
      <div className="field-line">
        <NumberBox
          {...typed}
          wide
          id={inputId}
          value={value}
          onChange={onChange}
          labelledBy={labelId}
          describedBy={describedBy}
          disabled={disabled}
          rejected={rejected}
          onRejectedChange={setRejected}
        />
      </div>
      <span id={hintId} className="visually-hidden">
        {typed.hint}
      </span>
      {rejected && (
        <p id={errorId} className="field-error" role="alert">
          {typed.invalidMessage}
        </p>
      )}
      {help && (
        <p id={helpId} className="field-help">
          {help}
        </p>
      )}
    </div>
  );
}
