import { useId, useState, type ReactNode } from "react";
import { NumberBox } from "./NumberBox";
import "./Field.css";
import "./SliderField.css";

interface SliderScale {
  min: number;
  max: number;
  step: number;
  /** Maps a value to a slider position when the slider is not linear (e.g. a log scale). */
  toPosition?: (value: number) => number;
  fromPosition?: (position: number) => number;
}

/** What every typed number needs: how to show it, read it and check it. */
export interface TypedNumber {
  format: (value: number) => string;
  parse: (text: string) => number;
  isValid: (value: number) => boolean;
  unit: string;
  inputMode: "decimal" | "numeric";
  /** Read by screen readers when the box gets focus. */
  hint: string;
  /** Shown under the field when a typed value is rejected. */
  invalidMessage: string;
}

interface Props extends TypedNumber {
  label: string;
  value: number;
  onChange: (value: number) => void;
  slider: SliderScale;
  /** Spoken value of the slider ("Rp 24,000,000,000"). */
  valueText: string;
  /** Visible line under the field. */
  help?: ReactNode;
  /** Extra content under the control line (e.g. a switch). */
  children?: ReactNode;
}

/** A labelled slider with a box to type the exact number. */
export function SliderField({ label, value, onChange, slider, valueText, help, children, ...typed }: Props) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const [rejected, setRejected] = useState(false);

  const position = slider.toPosition ? slider.toPosition(value) : value;
  const fill = slider.max > slider.min ? ((position - slider.min) / (slider.max - slider.min)) * 100 : 0;
  const describedBy = [rejected && errorId, help && helpId, hintId].filter(Boolean).join(" ");

  return (
    <div className="field has-slider">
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
          aria-describedby={help ? helpId : undefined}
          style={{ "--fill": `${fill}%` } as React.CSSProperties}
          onChange={(e) => {
            const pos = Number(e.target.value);
            onChange(slider.fromPosition ? slider.fromPosition(pos) : pos);
          }}
        />
        <NumberBox
          {...typed}
          value={value}
          onChange={onChange}
          labelledBy={labelId}
          describedBy={describedBy}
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
      {children}
    </div>
  );
}
