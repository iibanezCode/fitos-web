'use client';
import {Pencil, Trash2} from 'lucide-react';
import type {Unit} from '../account/api';
import {Card, IconButton, ListRow} from '../ui';
import {formatDay, formatWaist, formatWeight} from './body-format';
import type {Measurement} from './body-types';

/** The measurements as a carved list: the date, then the weight, the waist and the note, with edit and delete. */
export function BodyHistory({items, unit, disabled, onEdit, onDelete}: {items: Measurement[]; unit: Unit; disabled: boolean; onEdit: (item: Measurement) => void; onDelete: (item: Measurement) => void}) {
  return (
    <Card as="section" aria-labelledby="body-history-title">
      <h3 id="body-history-title">Historial</h3>
      <ul className="body-history">
        {items.map((item) => (
          <ListRow
            key={item.id}
            title={formatDay(item.date)}
            detail={
              <span className="body-history-values">
                <span>{formatWeight(item.weight_kg, unit)}</span>
                <span>{item.waist_cm === null ? 'Sin cintura' : `Cintura ${formatWaist(item.waist_cm)}`}</span>
                {item.note && <span className="body-note">{item.note}</span>}
              </span>
            }
            action={
              <span className="body-history-actions">
                <IconButton variant="quiet" icon={<Pencil />} label={`Editar el registro del ${formatDay(item.date)}`} disabled={disabled} onClick={() => onEdit(item)} />
                <IconButton variant="quiet" icon={<Trash2 />} label={`Eliminar el registro del ${formatDay(item.date)}`} disabled={disabled} onClick={() => onDelete(item)} />
              </span>
            }
          />
        ))}
      </ul>
    </Card>
  );
}
