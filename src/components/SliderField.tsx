import { useId, type ReactNode } from "react";
import "./SliderField.css";

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Read-out shown to the right of the slider, or a function given the visible label's id (for aria-labelledby). */
  display: ReactNode | ((labelId: string) => ReactNode);
  /** Spoken value for screen readers when the raw slider value is not meaningful. */
  valueText?: string;
}

export function SliderField({ label, value, min, max, step, onChange, display, valueText }: Props) {
  const id = useId();
  const labelId = `${id}-label`;
  const fill = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="field">
      <label id={labelId} htmlFor={id}>
        {label}
      </label>
      <div className="field-line">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueText}
          style={{ "--fill": `${fill}%` } as React.CSSProperties}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        {typeof display === "function" ? display(labelId) : display}
      </div>
    </div>
  );
}

export const Readout = ({ children }: { children: ReactNode }) => (
  <output className="readout">{children}</output>
);
