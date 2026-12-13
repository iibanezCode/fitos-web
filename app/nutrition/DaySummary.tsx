'use client';
import { useState } from 'react';
import { Button, ButtonLink } from '../ui';
import { kcal, left, macro, neutral } from './format';
import type { Nutrients, Target, Totals } from './types';

function Row({ label, consumed, rest }: { label: string; consumed: React.ReactNode; rest: string | null }) {
  return <div className="nutrition-summary-row"><dt>{label}</dt>{consumed !== null && <dd className="nutrition-summary-consumed">{consumed}</dd>}{rest !== null && <dd className="nutrition-summary-remaining">{rest}</dd>}</div>;
}

/** The day's totals against its target: a sticky raised layer over the meals (DESIGN.md «Layers»). */
export function DaySummary({ totals, target, remaining }: { totals: Totals | null; target: Target | null; remaining: Nutrients | null }) {
  const [expanded, setExpanded] = useState(false);
  if (!target) {
    if (!totals) return null;
    return <section className="nutrition-summary" aria-label="Resumen del día"><h2>Resumen del día</h2><dl><div><dt>Energía</dt><dd>{kcal(totals.kcal)} kcal</dd></div><div><dt>Proteína</dt><dd>{macro(totals.protein)} g</dd></div><div><dt>Carbohidratos</dt><dd>{macro(totals.carbs)} g</dd></div><div><dt>Grasa</dt><dd>{macro(totals.fat)} g</dd></div>{totals.fiber !== null && <div><dt>Fibra</dt><dd>{macro(totals.fiber)} g{totals.fiber_partial && <span className="nutrition-partial" aria-label="Fibra parcial: algunas entradas no incluyen fibra"> parcial</span>}</dd></div>}</dl><ButtonLink variant="tertiary" href="/app/nutricion/objetivo">Definir objetivo</ButtonLink></section>;
  }
  const detail = <dl className="nutrition-summary-grid" id="nutrition-summary-detail" data-collapsed={expanded ? undefined : 'true'}>
    <Row label="Energía" consumed={totals && `${kcal(totals.kcal)} de ${kcal(target.kcal)} kcal`} rest={remaining ? neutral(remaining.kcal, kcal, 'kcal') : null} />
    <Row label="Proteína" consumed={totals && `${macro(totals.protein)} de ${macro(target.protein)} g`} rest={remaining ? neutral(remaining.protein, macro, 'g') : null} />
    <Row label="Carbohidratos" consumed={totals && `${macro(totals.carbs)} de ${macro(target.carbs)} g`} rest={remaining ? neutral(remaining.carbs, macro, 'g') : null} />
    <Row label="Grasa" consumed={totals && `${macro(totals.fat)} de ${macro(target.fat)} g`} rest={remaining ? neutral(remaining.fat, macro, 'g') : null} />
    {(totals !== null && totals.fiber !== null) || (remaining !== null && remaining.fiber !== null) ? <Row label="Fibra" consumed={totals !== null && totals.fiber !== null ? <>{macro(totals.fiber)} g{totals.fiber_partial && <span className="nutrition-partial" aria-label="Fibra parcial: algunas entradas no incluyen fibra"> parcial</span>}</> : null} rest={remaining && remaining.fiber !== null ? neutral(remaining.fiber, macro, 'g de fibra') : null} /> : null}
  </dl>;
  return <section className="nutrition-summary" aria-label="Resumen del día"><h2 className="nutrition-summary-title">Resumen del día</h2>
    <div className="nutrition-summary-line"><strong>{remaining ? left(remaining.kcal, kcal, 'kcal') : 'Objetivo definido'}</strong><span className="nutrition-summary-toggle"><Button variant="tertiary" aria-expanded={expanded} aria-controls="nutrition-summary-detail" onClick={() => setExpanded(value => !value)}>Ver detalle</Button></span></div>
    {detail}
  </section>;
}
