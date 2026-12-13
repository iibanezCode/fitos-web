import { Fragment } from "react";
import "./ui.css";

/**
 * The macros of a day, a food or a recipe in one line (DESIGN.md «Page structure»): «Proteína 96 g ·
 * Carbohidratos 148 g · Grasas 34 g», plus «Fibra» when it is known, in tabular figures. The caller
 * picks whole grams (0) or one decimal (1, the default).
 */
export function MacroLine({ protein, carbs, fat, fiber, digits = 1 }: { protein: number; carbs: number; fat: number; fiber?: number | null; digits?: 0 | 1 }) {
  const grams = new Intl.NumberFormat("es-ES", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const items: [string, number][] = [["Proteína", protein], ["Carbohidratos", carbs], ["Grasas", fat]];
  if (typeof fiber === "number") items.push(["Fibra", fiber]);
  return (
    <p className="ui-macro-line">
      {items.map(([label, value], index) => (
        <Fragment key={label}>
          {index > 0 && <span className="ui-macro-line-separator" aria-hidden="true"> · </span>}
          <span className="ui-macro-line-item">
            {label} <span className="ui-macro-line-value">{grams.format(value)} g</span>
          </span>
        </Fragment>
      ))}
    </p>
  );
}
