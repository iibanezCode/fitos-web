import { Utensils } from 'lucide-react';
import { Badge, Card, EmptyState } from '../ui';
import { date, kcal, macro } from './format';
import type { Target } from './types';

export function TargetHistory({ targets }: { targets: Target[] }) {
  return <section className="nutrition-target-history" aria-label="Historial de objetivos"><h2>Historial</h2>
    {targets.length === 0 ? <EmptyState icon={Utensils} title="Aún no hay objetivos guardados" /> : <Card as="ol">{targets.map(item => <li key={item.id}>
      <span className="nutrition-target-history-values"><strong>{kcal(item.kcal)} kcal</strong> · P {macro(item.protein)} g · C {macro(item.carbs)} g · G {macro(item.fat)} g{item.fiber !== null && ` · Fibra ${macro(item.fiber)} g`}</span>
      <span className="nutrition-muted">Desde el {date(item.effective_from)}{item.effective_to ? ` hasta el ${date(item.effective_to)}` : ''}</span>
      {item.effective_to === null && <Badge tone="positive">Activo</Badge>}
    </li>)}</Card>}
  </section>;
}
