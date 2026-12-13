"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./classes";
import "./ui.css";

export type SegmentedOption = { value: string; label: ReactNode; href?: string };

/**
 * One segmented control per screen (DESIGN.md «Navigation and segmented controls»): a carved
 * track with the selected option raised. Options with href navigate (aria-current); otherwise
 * they are buttons with aria-pressed that switch a view inside the tab.
 */
export function Segmented({ label, options, value, onChange }: { label: string; options: SegmentedOption[]; value: string; onChange?: (value: string) => void }) {
  const links = options.every((option) => option.href !== undefined);
  if (links) {
    return (
      <nav aria-label={label} className="ui-segmented ui-segmented--links">
        {options.map((option) => (
          <Link key={option.value} href={option.href!} className="ui-segmented-option" aria-current={option.value === value ? "page" : undefined}>
            {option.label}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <div role="group" aria-label={label} className="ui-segmented ui-segmented--buttons">
      {options.map((option) => (
        <button key={option.value} type="button" className="ui-segmented-option" aria-pressed={option.value === value} onClick={() => onChange?.(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export type TabItem = { id: string; label: ReactNode; content: ReactNode };

/** Tabs with the segmented look and real tab semantics: arrows (wrapping), Home and End. */
export function Tabs({ label, items, value, onChange }: { label: string; items: TabItem[]; value?: string; onChange?: (id: string) => void }) {
  const base = useId();
  const [own, setOwn] = useState(items[0]?.id);
  const selected = value ?? own;
  const refs = useRef(new Map<string, HTMLButtonElement>());
  function select(id: string) {
    if (value === undefined) setOwn(id);
    onChange?.(id);
    refs.current.get(id)?.focus();
  }
  function key(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = items.length - 1;
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(items[next].id);
  }
  return (
    <div className="ui-tabs">
      <div role="tablist" aria-label={label} className="ui-tabs-list">
        {items.map((item, index) => {
          const active = item.id === selected;
          return (
            <button
              key={item.id}
              ref={(element) => {
                if (element) refs.current.set(item.id, element);
                else refs.current.delete(item.id);
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${item.id}`}
              aria-selected={active}
              aria-controls={`${base}-panel-${item.id}`}
              tabIndex={active ? 0 : -1}
              className={cx("ui-tabs-tab", active && "ui-tabs-tab--selected")}
              onClick={() => select(item.id)}
              onKeyDown={(event) => key(event, index)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div key={item.id} role="tabpanel" id={`${base}-panel-${item.id}`} aria-labelledby={`${base}-tab-${item.id}`} hidden={item.id !== selected} className="ui-tabs-panel">
          {item.content}
        </div>
      ))}
    </div>
  );
}
