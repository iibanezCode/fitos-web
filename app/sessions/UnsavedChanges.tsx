import {formatWeight} from '../account/units';
import {Button, Card} from '../ui';
import type {UnsavedSet} from './logger-state';
export function UnsavedChanges({items, onDiscard}: {items: UnsavedSet[]; onDiscard: () => void}) {
 if (!items.length) return null;
 return <Card as="section" aria-label="Tus cambios sin guardar"><h2>Tus cambios sin guardar</h2><p>Solo lectura · No se han aplicado a la sesión</p><ul className="session-unsaved">{items.map((item, i) => <li key={i}>{item.name} · Serie {item.index}: {item.set.weight_kg == null ? '— kg' : formatWeight(item.set.weight_kg, 'kg')} × {item.set.reps ?? '—'} repeticiones{item.set.completed ? ' · Completada' : ' · Pendiente'}</li>)}</ul><div className="session-actions"><Button onClick={onDiscard}>Descartar lista</Button></div></Card>;
}
