"use client";

import { useId, type ReactNode } from "react";
import { cx } from "./classes";
import "./ui.css";

export type RadioOption<T extends string> = { value: T; label: ReactNode };

/** A labelled choice of one option among a few, on native radios (a fieldset with its legend). */
export function RadioGroup<T extends string>({ label, name, options, value, onChange, hint, disabled }: { label: ReactNode; name?: string; options: readonly RadioOption<T>[]; value: T; onChange: (value: T) => void; hint?: ReactNode; disabled?: boolean }) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <fieldset className={cx("ui-radio-group", disabled && "ui-radio-group--disabled")} disabled={disabled} aria-describedby={hint ? hintId : undefined}>
      <legend className="ui-radio-group-label">{label}</legend>
      <div className="ui-radio-options">
        {options.map((option) => (
          <label key={option.value} className="ui-radio">
            <input type="radio" className="ui-radio-input" name={name ?? id} value={option.value} checked={value === option.value} disabled={disabled} onChange={() => onChange(option.value)} />
            <span className="ui-radio-label">{option.label}</span>
          </label>
        ))}
      </div>
      {hint && (
        <p className="ui-field-hint" id={hintId}>
          {hint}
        </p>
      )}
    </fieldset>
  );
}
