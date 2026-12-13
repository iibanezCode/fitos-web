"use client";

import { ChevronDown, CircleAlert } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "./classes";
import { DecimalInput, DecimalNumberInput } from "./DecimalInput";
import "./ui.css";

type Frame = {
  label: ReactNode;
  hint?: ReactNode;
  /** Shown under the control as its own alert, linked with aria-describedby and marked aria-invalid. */
  error?: ReactNode;
  /** A fixed id for the error, so another control can point at the same message. */
  errorId?: string;
  /** The caller's own descriptions; kept first, before the unit, the hint and the error. */
  "aria-describedby"?: string;
};

type Wiring = { id: string; "aria-describedby"?: string; "aria-invalid"?: true };

/** Label above, control, hint and error below (DESIGN.md «Inputs and forms»). Without an error the caller's aria-invalid stays. */
function FieldFrame({ kind, label, hideLabel, hint, error, errorId: fixedErrorId, "aria-describedby": described, unitId, disabled, children }: Frame & { kind: string; hideLabel?: boolean; unitId?: string; disabled?: boolean; children: (wiring: Wiring) => ReactNode }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = fixedErrorId ?? `${id}-error`;
  const describedBy = [described, unitId, hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ");
  return (
    <div className={cx("ui-field", `ui-${kind}`, error ? "ui-field--error" : null, disabled && "ui-field--disabled")}>
      <label className={cx("ui-field-label", hideLabel && "sr-only")} htmlFor={id}>{label}</label>
      {children({ id, "aria-describedby": describedBy || undefined, ...(error ? { "aria-invalid": true as const } : {}) })}
      {hint && <p className="ui-field-hint" id={hintId}>{hint}</p>}
      {error && (
        <p className="ui-field-error" id={errorId} role="alert">
          <CircleAlert aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

type Native<T> = Omit<T, "className" | "style" | "id">;

export type FieldType = "text" | "email" | "password" | "search" | "tel" | "url" | "date" | "time";

/** A labelled text input. */
export function Field({ label, hint, error, errorId, "aria-describedby": described, type = "text", ...input }: Frame & Native<InputHTMLAttributes<HTMLInputElement>> & { type?: FieldType; ref?: Ref<HTMLInputElement> }) {
  return (
    <FieldFrame kind="field" label={label} hint={hint} error={error} errorId={errorId} aria-describedby={described} disabled={input.disabled}>
      {(wiring) => <input {...input} {...wiring} type={type} className="ui-control" />}
    </FieldFrame>
  );
}

/** A native select with its own arrow; options are its children. */
export function Select({ label, hint, error, errorId, "aria-describedby": described, children, ...select }: Frame & Native<SelectHTMLAttributes<HTMLSelectElement>> & { children: ReactNode; ref?: Ref<HTMLSelectElement> }) {
  return (
    <FieldFrame kind="select" label={label} hint={hint} error={error} errorId={errorId} aria-describedby={described} disabled={select.disabled}>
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

/**
 * A multi-line field; with grow it starts at one line and its height follows the content up to the
 * CSS maximum, then scrolls. hideLabel keeps the label for assistive technology only (the chat
 * composer); counter shows «length/maxLength» inside the box and adds it to the description.
 */
export function Textarea({ label, hideLabel, hint, error, errorId, "aria-describedby": described, grow, counter, onInput, ...textarea }: Frame & Native<TextareaHTMLAttributes<HTMLTextAreaElement>> & { grow?: boolean; hideLabel?: boolean; counter?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const countId = useId();
  const [typed, setTyped] = useState(String(textarea.defaultValue ?? "").length);
  const length = textarea.value !== undefined ? String(textarea.value).length : typed;
  const fit = () => {
    const element = ref.current;
    if (!grow || !element) return;
    element.style.height = "auto";
    // scrollHeight leaves out the borders that border-box sizing counts.
    element.style.height = `${element.scrollHeight + element.offsetHeight - element.clientHeight}px`;
  };
  useLayoutEffect(fit);
  const showCount = counter && textarea.maxLength !== undefined;
  const descriptions = [described, showCount ? countId : null].filter(Boolean).join(" ") || undefined;
  return (
    <FieldFrame kind="textarea" label={label} hideLabel={hideLabel} hint={hint} error={error} errorId={errorId} aria-describedby={descriptions} disabled={textarea.disabled}>
      {(wiring) => {
        const control = (
          <textarea
            {...textarea}
            {...wiring}
            ref={ref}
            className={cx("ui-control", grow && "ui-control--grow")}
            onInput={(event) => {
              fit();
              setTyped(event.currentTarget.value.length);
              onInput?.(event);
            }}
          />
        );
        if (!showCount) return control;
        return (
          <span className="ui-textarea-box">
            {control}
            <span className="ui-textarea-count" id={countId}>
              {length}/{textarea.maxLength}
            </span>
          </span>
        );
      }}
    </FieldFrame>
  );
}

type NativeNumber = Native<Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "onInvalid" | "type" | "inputMode">>;
type TextMode = { value: string; onChange: (text: string) => void; onValue?: never; onInvalid?: never };
type NumberMode = { value: number | null; onValue: (value: number | null) => void; onInvalid?: (id: string, invalid: boolean) => void; onChange?: never };

/** A decimal field with the Spanish comma, tabular figures and its unit inside the box. */
export function NumberField({ label, hint, error, errorId, "aria-describedby": described, unit, ...field }: Frame & NativeNumber & { unit?: string } & (TextMode | NumberMode)) {
  const unitId = useId();
  return (
    <FieldFrame kind="number-field" label={label} hint={hint} error={error} errorId={errorId} aria-describedby={described} unitId={unit ? unitId : undefined} disabled={field.disabled}>
      {(wiring) => {
        const control = { ...wiring, className: "ui-control" };
        return (
          <span className={cx("ui-number-box", unit && "ui-number-box--unit")}>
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
