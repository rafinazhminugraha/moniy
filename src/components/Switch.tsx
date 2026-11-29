import { useId, type ReactNode } from "react";
import "./Switch.css";

interface Props {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Visible line under the switch. */
  help?: ReactNode;
  /** Sized to its label, for toolbars. */
  inline?: boolean;
}

/** An on/off switch: the whole row is the control, so it is easy to hit. */
export function Switch({ label, checked, onChange, help, inline }: Props) {
  const helpId = useId();
  return (
    <div className={inline ? "switch-field inline" : "switch-field"}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={help ? helpId : undefined}
        className="switch-row"
        onClick={() => onChange(!checked)}
      >
        <span className="switch-label">{label}</span>
        <span className="switch-track" aria-hidden="true">
          <span className="switch-thumb" />
        </span>
      </button>
      {help && (
        <p id={helpId} className="switch-help">
          {help}
        </p>
      )}
    </div>
  );
}
