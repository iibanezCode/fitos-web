import type { InputHTMLAttributes, ReactNode } from "react";
import { cx } from "./classes";
import "./ui.css";

type NativeCheckbox = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className" | "style" | "children">;

/** A labelled checkbox: the text first, then a carved 24 px box; the whole label is a 44 px target. */
export function Checkbox({ label, ...input }: NativeCheckbox & { label: ReactNode }) {
  return (
    <label className={cx("ui-checkbox", input.disabled && "ui-checkbox--disabled")}>
      <span className="ui-checkbox-label">{label}</span>
      <input {...input} type="checkbox" className="ui-checkbox-input" />
    </label>
  );
}
