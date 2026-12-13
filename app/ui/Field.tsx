"use client";

import { ChevronDown, CircleAlert } from "lucide-react";
import { useId, useLayoutEffect, useRef, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "./classes";
import { DecimalInput, DecimalNumberInput } from "./DecimalInput";
import "./ui.css";

type Frame = {
  label: ReactNode;
  hint?: ReactNode;
  /** Shown under the control, linked with aria-describedby and marked aria-invalid. */
  error?: ReactNode;
};

type Wiring = { id: string; "aria-describedby"?: string; "aria-invalid"?: true };

/** Label above, control, hint and error below (DESIGN.md «Inputs and forms»). Without an error the caller's aria-invalid stays. */
function FieldFrame({ kind, label, hint, error, disabled, children }: Frame & { kind: string; disabled?: boolean; children: (wiring: Wiring) => ReactNode }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ");
  return (
    <div className={cx("ui-field", `ui-${kind}`, error ? "ui-field--error" : null, disabled && "ui-field--disabled")}>
      <label className="ui-field-label" htmlFor={id}>{label}</label>
      {children({ id, "aria-describedby": describedBy || undefined, ...(error ? { "aria-invalid": true as const } : {}) })}
      {hint && <p className="ui-field-hint" id={hintId}>{hint}</p>}
      {error && (
        <p className="ui-field-error" id={errorId} role="alert">
          <CircleAlert aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

type Native<T> = Omit<T, "className" | "style" | "id">;

export type FieldType = "text" | "email" | "password" | "search" | "tel" | "url" | "date" | "time";

/** A labelled text input. */
export function Field({ label, hint, error, type = "text", ...input }: Frame & Native<InputHTMLAttributes<HTMLInputElement>> & { type?: FieldType; ref?: Ref<HTMLInputElement> }) {
  return (
    <FieldFrame kind="field" label={label} hint={hint} error={error} disabled={input.disabled}>
      {(wiring) => <input {...input} {...wiring} type={type} className="ui-control" />}
    </FieldFrame>
  );
}

/** A native select with its own arrow; options are its children. */
export function Select({ label, hint, error, children, ...select }: Frame & Native<SelectHTMLAttributes<HTMLSelectElement>> & { children: ReactNode; ref?: Ref<HTMLSelectElement> }) {
  return (
    <FieldFrame kind="select" label={label} hint={hint} error={error} disabled={select.disabled}>
      {(wiring) => (
        <span className="ui-select-box">
          <select {...select} {...wiring} className="ui-control">
            {children}
          </select>
          <ChevronDown className="ui-select-arrow" aria-hidden="true" />
        </span>
      )}
    </FieldFrame>
  );
}

/** A multi-line field; with grow its height follows the content up to the CSS maximum. */
export function Textarea({ label, hint, error, grow, onInput, ...textarea }: Frame & Native<TextareaHTMLAttributes<HTMLTextAreaElement>> & { grow?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fit = () => {
    const element = ref.current;
    if (!grow || !element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  };
  useLayoutEffect(fit);
  return (
    <FieldFrame kind="textarea" label={label} hint={hint} error={error} disabled={textarea.disabled}>
      {(wiring) => (
        <textarea
          {...textarea}
          {...wiring}
          ref={ref}
          className={cx("ui-control", grow && "ui-control--grow")}
          onInput={(event) => {
            fit();
            onInput?.(event);
          }}
        />
      )}
    </FieldFrame>
  );
}

type NativeNumber = Native<Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "onInvalid" | "type" | "inputMode">>;
type TextMode = { value: string; onChange: (text: string) => void; onValue?: never; onInvalid?: never };
type NumberMode = { value: number | null; onValue: (value: number | null) => void; onInvalid?: (id: string, invalid: boolean) => void; onChange?: never };

/** A decimal field with the Spanish comma, tabular figures and its unit inside the box. */
export function NumberField({ label, hint, error, unit, ...field }: Frame & NativeNumber & { unit?: string } & (TextMode | NumberMode)) {
  const unitId = useId();
  return (
    <FieldFrame kind="number-field" label={label} hint={hint} error={error} disabled={field.disabled}>
      {(wiring) => {
        const control = { ...wiring, "aria-describedby": [unit ? unitId : null, wiring["aria-describedby"]].filter(Boolean).join(" ") || undefined, className: "ui-control" };
        return (
          <span className="ui-number-box">
            {field.onValue ? (
              <DecimalNumberInput {...(field as NativeNumber & NumberMode)} {...control} />
            ) : (
              <DecimalInput {...(field as NativeNumber & TextMode)} {...control} />
            )}
            {unit && <span className="ui-number-unit" id={unitId}>{unit}</span>}
          </span>
        );
      }}
    </FieldFrame>
  );
}
