import type { ReactNode } from 'react';
import { Card, ListRow, Stat } from '../ui';
import type { ClientSummary, NutritionData, ProgressData, Row, TrainingData } from '../collaboration/api';
import { decimal, duration, pick, quantity, shortDate, weeks } from '../collaboration/format';

export type ScopeData =
  | { scope: 'summary' }
  | { scope: 'training'; body: TrainingData }
  | { scope: 'nutrition'; body: NutritionData }
  | { scope: 'progress'; body: ProgressData };

const str = (v: unknown) => (typeof v === 'string' && v ? v : null);
const date = (v: unknown) => { const s = str(v); return s ? shortDate(s, 'UTC') : null; };
const first = (row: Row, ...keys: string[]) => { for (const k of keys) { const v = row[k]; if (typeof v === 'string' && v) return v; } return null; };
const num = (row: Row, ...keys: string[]) => pick(row, ...keys);
const join = (parts: (string | null)[]) => parts.filter(Boolean).join(' · ');
const Empty = ({ name, what }: { name: string; what: string }) => <p className="pro-muted">{name} aún no ha registrado {what}.</p>;
const Block = ({ title, children }: { title: string; children: ReactNode }) => <Card as="section" aria-label={title}><h2>{title}</h2>{children}</Card>;
const Stats = ({ children }: { children: ReactNode }) => <div className="pro-stats">{children}</div>;

export function SummaryView({ summary }: { summary: ClientSummary }) {
  const { training, nutrition, progress } = summary;
  const target = nutrition ? pick(nutrition.target, 'calories', 'kcal') : null;
  const weight = progress ? pick(progress.latest_weight, 'weight_kg', 'value') : null;
  const waist = progress ? pick(progress.latest_waist, 'waist_cm', 'value') : null;
  return <>
    {training && <Block title="Entreno"><Stats>
      <Stat label="Última sesión" value={date(training.last_session_at) ?? 'Sin sesiones'} />
      <Stat label="Sesiones en 30 días" value={String(pick(training.sessions_last_30_days) ?? 0)} />
    </Stats></Block>}
    {nutrition && <Block title="Nutrición"><Stats>
      <Stat label="Objetivo diario activo" value={target === null ? 'Sin objetivo' : String(Math.round(target))} unit={target === null ? undefined : 'kcal'} />
      <Stat label="Días registrados en 7 días" value={String(pick(nutrition.days_logged_last_7) ?? 0)} />
    </Stats></Block>}
    {progress && <Block title="Progreso"><Stats>
      <Stat label="Último peso" value={weight === null ? 'Sin registro' : decimal(weight)} unit={weight === null ? undefined : 'kg'} />
      <Stat label="Última cintura" value={waist === null ? 'Sin registro' : decimal(waist)} unit={waist === null ? undefined : 'cm'} />
      <Stat label="Racha de entrenamiento" value={weeks(pick(progress.streak_weeks) ?? 0)} />
    </Stats></Block>}
    <Card as="section" variant="flat" aria-label="Qué ves aquí"><h2>Qué ves aquí</h2><p className="pro-muted">Solo lo que {summary.client.name} ha decidido compartir contigo. No hay recetas, notas privadas ni datos de otros ámbitos.</p></Card>
  </>;
}

export function TrainingView({ data, name }: { data: TrainingData; name: string }) {
  return <>
    <Block title="Sesiones">
      {data.sessions.length === 0 ? <Empty name={name} what="sesiones" /> : <ul className="pro-list">{data.sessions.map((s, i) => {
        const cardio = s.kind === 'cardio';
        const sets = Array.isArray(s.sets) ? s.sets.length : null;
        return <ListRow key={str(s.id) ?? i} title={<strong className="pro-wrap">{first(s, 'routine_name', 'name', 'title') ?? (cardio ? 'Cardio' : 'Sesión libre')}</strong>}
          detail={join([date(s.started_at) ?? date(s.date), cardio ? 'Cardio' : 'Fuerza', sets !== null ? `${sets} series` : null, num(s, 'duration_s') !== null ? duration(num(s, 'duration_s')!) : null, quantity(num(s, 'distance_km'), 'km'), quantity(num(s, 'volume_kg'), 'kg')])} />;
      })}</ul>}
    </Block>
    <Block title="Rutinas">
      {data.routines.length === 0 ? <Empty name={name} what="rutinas" /> : <ul className="pro-list">{data.routines.map((r, i) => <ListRow key={str(r.id) ?? i} title={<strong className="pro-wrap">{first(r, 'name', 'title') ?? 'Rutina'}</strong>} />)}</ul>}
    </Block>
    <Block title="Volumen semanal">
      {data.weekly_volume.length === 0 ? <Empty name={name} what="volumen" /> : <ul className="pro-list">{data.weekly_volume.map((w, i) => <ListRow key={i} title={<span className="pro-wrap">Semana del {date(w.week_start) ?? '—'}</span>} detail={join([num(w, 'sessions') !== null ? `${num(w, 'sessions')} sesiones` : null])} value={quantity(num(w, 'volume_kg'), 'kg') ?? ''} />)}</ul>}
    </Block>
  </>;
}

export function NutritionView({ data, name }: { data: NutritionData; name: string }) {
  const t = data.target && typeof data.target === 'object' ? (data.target as Row) : null;
  const kcal = pick(data.target, 'calories', 'kcal');
  return <>
    <Block title="Objetivo diario">
      {kcal === null ? <p className="pro-muted">{name} no tiene un objetivo activo.</p> : <Stats>
        <Stat label="Objetivo diario activo" value={String(Math.round(kcal))} unit="kcal" />
        {t && num(t, 'protein', 'protein_g') !== null && <Stat label="Proteína" value={String(num(t, 'protein', 'protein_g'))} unit="g" />}
      </Stats>}
    </Block>
    <Block title="Días registrados">
      {data.days.length === 0 ? <Empty name={name} what="comidas" /> : <ul className="pro-list">{data.days.map((d, i) => <ListRow key={str(d.date) ?? i} title={<strong>{date(d.date) ?? '—'}</strong>}
        detail={join([quantity(num(d, 'calories'), 'kcal'), quantity(num(d, 'protein'), 'g') && `Proteína ${quantity(num(d, 'protein'), 'g')}`, quantity(num(d, 'carbs'), 'g') && `Carbohidratos ${quantity(num(d, 'carbs'), 'g')}`, quantity(num(d, 'fat'), 'g') && `Grasas ${quantity(num(d, 'fat'), 'g')}`])} />)}</ul>}
    </Block>
  </>;
}

const point = (r: Row, ...keys: string[]) => ({ day: date(r.date), value: num(r, ...keys) });
export function ProgressView({ data, name }: { data: ProgressData; name: string }) {
  const rec = data.records;
  const records: Row[] = Array.isArray(rec) ? (rec as Row[]) : rec && typeof rec === 'object' && Array.isArray((rec as Row).exercises) ? ((rec as Row).exercises as Row[]) : [];
  const trend = (rows: Row[], unit: string, ...keys: string[]) => rows.length === 0 ? <Empty name={name} what="mediciones" /> : <ul className="pro-list">{rows.map((r) => point(r, ...keys)).slice(-8).reverse().map((p, i) => <ListRow key={i} title={<strong>{p.day ?? '—'}</strong>} value={quantity(p.value, unit) ?? ''} />)}</ul>;
  return <>
    <Block title="Racha de entrenamiento"><p>{weeks(pick(data.streak_weeks) ?? 0)}</p></Block>
    <Block title="Peso">{trend(data.weight_trend, 'kg', 'weight_kg', 'value')}</Block>
    <Block title="Cintura">{trend(data.waist_trend, 'cm', 'waist_cm', 'value')}</Block>
    <Block title="Récords">
      {records.length === 0 ? <Empty name={name} what="récords" /> : <ul className="pro-list">{records.map((r, i) => <ListRow key={str(r.exercise_id) ?? i} title={<strong className="pro-wrap">{first(r, 'name', 'exercise_name') ?? 'Récord'}</strong>} detail={join([date(r.date), num(r, 'reps') !== null ? `${num(r, 'reps')} repeticiones` : null])} value={quantity(num(r, 'weight_kg'), 'kg') ?? ''} />)}</ul>}
    </Block>
  </>;
}
