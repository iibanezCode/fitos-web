"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { cx } from "./classes";
import { Spinner } from "./Spinner";
import "./ui.css";
import type { ButtonVariant, IconButtonVariant } from "./variants";

type NativeButton = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "style">;

export type ButtonProps = NativeButton & {
  variant?: ButtonVariant;
  /** Full width at the large control height (form and sheet actions). */
  wide?: boolean;
  /** Keeps the width, shows the spinner, sets aria-busy and ignores clicks. */
  busy?: boolean;
  icon?: ReactNode;
};

/** The shared button (DESIGN.md «Buttons»): primary, secondary (default), tertiary or danger. */
export function Button({ variant = "secondary", wide, busy, icon, type = "button", onClick, children, ...rest }: ButtonProps) {
  function click(event: MouseEvent<HTMLButtonElement>) {
    if (busy) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }
  return (
    <button
      {...rest}
      type={type}
      className={cx("ui-button", `ui-button--${variant}`, wide && "ui-button--wide", busy && "ui-button--busy")}
      aria-busy={busy || undefined}
      aria-disabled={busy || rest["aria-disabled"] || undefined}
      onClick={click}
    >
      <span className="ui-button-label">
        {icon && <span className="ui-button-icon" aria-hidden="true">{icon}</span>}
        {children}
      </span>
      {busy && <Spinner />}
    </button>
  );
}

type NativeLink = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "style" | "href">;

export type ButtonLinkProps = NativeLink & {
  href: string;
  variant?: ButtonVariant;
  wide?: boolean;
  icon?: ReactNode;
};

/** A link that looks like a Button, for navigation. */
export function ButtonLink({ href, variant = "secondary", wide, icon, children, ...rest }: ButtonLinkProps) {
  return (
    <Link {...rest} href={href} className={cx("ui-button", "ui-button-link", `ui-button--${variant}`, wide && "ui-button--wide")}>
      <span className="ui-button-label">
        {icon && <span className="ui-button-icon" aria-hidden="true">{icon}</span>}
        {children}
      </span>
    </Link>
  );
}

export type IconButtonProps = Omit<NativeButton, "children" | "aria-label"> & {
  /** The accessible name; an icon-only control always has one. */
  label: string;
  icon: ReactNode;
  variant?: IconButtonVariant;
};

/** A 44 px round button with an icon and a required accessible name. */
export function IconButton({ label, icon, variant = "raised", type = "button", ...rest }: IconButtonProps) {
  return (
    <button {...rest} type={type} aria-label={label} className={cx("ui-icon-button", `ui-icon-button--${variant}`)}>
      <span className="ui-icon-button-icon" aria-hidden="true">{icon}</span>
    </button>
  );
}
