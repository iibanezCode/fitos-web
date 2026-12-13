import { Figure } from '../ui';

/** The figures a profile shares (DESIGN.md §9, the same on the public page and in the preview). */
export function ProfileFigures({ streak, sessions }: { streak?: number; sessions?: number }) {
  if (streak === undefined && sessions === undefined) return null;
  return <dl className="community-figures">
    {streak !== undefined && <Figure label="Racha de entrenamiento" value={`${streak} ${streak === 1 ? 'semana' : 'semanas'} de racha`} />}
    {sessions !== undefined && <Figure label="Completadas esta semana" value={`${sessions} ${sessions === 1 ? 'sesión' : 'sesiones'} esta semana`} />}
  </dl>;
}
