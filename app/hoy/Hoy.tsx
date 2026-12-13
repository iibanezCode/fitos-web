'use client';
import {useEffect, useRef, useState} from 'react';
import {useProfile, useUnits} from '../account/ProfileProvider';
import {HistoryError, historyMessage} from '../history/api';
import {nutrition, NutritionError} from '../nutrition/api';
import type {NutritionDay} from '../nutrition/types';
import {progress, ProgressError} from '../progress/api';
import {bodyApi, BodyError} from '../progress/body-api';
import type {BodySummary} from '../progress/body-types';
import {formatToday, localHour} from '../progress/format';
import {hasHistory} from '../progress/history';
import type {TodaySession, TrainingProgress, WeekProgress} from '../progress/types';
import {ButtonLink, PageHeader} from '../ui';
import {CardError} from './CardError';
import {EntrenoCard} from './EntrenoCard';
import {NutritionCard} from './NutritionCard';
import {ProgressCard} from './ProgressCard';
import {StreakSheet} from './StreakSheet';
import {TodaySessions} from './TodaySessions';
import {sessions} from './format';
import './hoy.css';

type Result<T> = {value: T | null; error: unknown};
type Summary = {week: Result<WeekProgress>; today: Result<TodaySession[]>; training: TrainingProgress | null; history: boolean | null; historyError: unknown; loading: boolean};
type Load<T> = {value: T | null; error: unknown; loading: boolean};
const empty = <T,>(): Result<T> => ({value: null, error: null});
const loadingSummary = (): Summary => ({week: empty(), today: empty(), training: null, history: null, historyError: null, loading: true});
const pending = <T,>(): Load<T> => ({value: null, error: null, loading: true});
const expired = (error: unknown) => (error instanceof ProgressError || error instanceof HistoryError || error instanceof NutritionError || error instanceof BodyError) && error.status === 401;

function greeting(now: Date, timeZone: string) {
  const hour = localHour(now, timeZone);
  return hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';
}

/** Load once the profile is known, again on each retry, and keep only the latest answer. */
function useLoad<T>(ready: boolean, keys: unknown[], load: () => Promise<T>): Load<T> {
  const [state, setState] = useState<Load<T>>(pending);
  const generation = useRef(0);
  useEffect(() => {
    if (!ready) return;
    const id = ++generation.current;
    setState(pending());
    load().then(
      (value) => { if (id === generation.current) setState({value, error: null, loading: false}); },
      (error: unknown) => { if (id === generation.current) setState({value: null, error, loading: false}); },
    );
    return () => { generation.current++; };
  }, [ready, ...keys]);
  return state;
}

/** Hoy (NAV-R03, DESIGN.md «Today dashboard»): the header, the Entreno, Nutrición and Progreso cards and today's sessions. */
export function Hoy() {
  const profile = useProfile(), units = useUnits() || 'kg', timeZone = profile.profile?.timezone || 'Europe/Madrid';
  const ready = profile.status === 'ready' || profile.status === 'error';
  const [summary, setSummary] = useState<Summary>(loadingSummary);
  const [attempt, setAttempt] = useState(0), [bodyAttempt, setBodyAttempt] = useState(0), [dayAttempt, setDayAttempt] = useState(0);
  const [streakOpen, setStreakOpen] = useState(false);
  const generation = useRef(0), badge = useRef<HTMLButtonElement>(null), now = new Date();
  // The week, today's sessions, the training summary and, only when neither shows a session, the history check.
  useEffect(() => {
    if (!ready) return;
    const id = ++generation.current;
    setSummary(loadingSummary());
    (async () => {
      const [w, t, tr] = await Promise.allSettled([progress.week(), progress.today(), progress.training()]);
      const week: Result<WeekProgress> = w.status === 'fulfilled' ? {value: w.value, error: null} : {value: null, error: w.reason};
      const today: Result<TodaySession[]> = t.status === 'fulfilled' ? {value: t.value, error: null} : {value: null, error: t.reason};
      const training = tr.status === 'fulfilled' ? tr.value : null;
      let history: boolean | null = Boolean((week.value?.sessions || 0) > 0 || (today.value?.length || 0) > 0), historyError: unknown = null;
      if (!history) try { history = await hasHistory(); } catch (error) { history = null; historyError = error; }
      if (id === generation.current) setSummary({week, today, training, history, historyError, loading: false});
    })();
    return () => { generation.current++; };
  }, [ready, timeZone, attempt]);
  // Each card reloads on its own: the body summary with the whole summary or its own retry, the day only with its retry.
  const body = useLoad<BodySummary>(ready, [timeZone, attempt, bodyAttempt], () => bodyApi.summary());
  const day = useLoad<NutritionDay>(ready, [timeZone, dayAttempt], () => nutrition.day());
  const loading = !ready || summary.loading;
  const retry = () => setAttempt((n) => n + 1);
  const todayCount = !loading ? summary.today.value?.length ?? 0 : 0;
  return (
    <div className="hoy">
      <header className="hoy-header">
        <p className="hoy-date">{formatToday(now, timeZone)}</p>
        <PageHeader title="Hoy" />
        <p className="hoy-greeting">{greeting(now, timeZone)}{profile.profile?.display_name ? `, ${profile.profile.display_name}` : ''}</p>
        {todayCount > 0 && <p className="hoy-count">{sessions(todayCount)} hoy</p>}
      </header>
      <section className="hoy-domains" aria-label="Resumen">
        <div className="hoy-cards">
          <EntrenoCard
            loading={loading}
            week={summary.week.value}
            error={summary.week.error}
            expired={expired(summary.week.error)}
            training={summary.training}
            units={units}
            onRetry={retry}
            badge={badge}
            onStreak={() => setStreakOpen(true)}
          />
          <NutritionCard loading={!ready || day.loading} day={day.value} error={day.error} expired={expired(day.error)} onRetry={() => setDayAttempt((n) => n + 1)} />
          <ProgressCard loading={!ready || body.loading} body={body.value} error={body.error} expired={expired(body.error)} units={units} onRetry={() => setBodyAttempt((n) => n + 1)} />
        </div>
      </section>
      {streakOpen && summary.training && <StreakSheet training={summary.training} restoreFocusTo={badge.current} onClose={() => setStreakOpen(false)} />}
      <TodaySessions
        loading={loading}
        items={summary.today.value}
        error={summary.today.error}
        expired={expired(summary.today.error)}
        history={summary.history}
        timeZone={timeZone}
        onRetry={retry}
      />
      {!loading && Boolean(summary.historyError) && (
        <div className="hoy-history-error">
          <CardError message={historyMessage(summary.historyError)} expired={expired(summary.historyError)} retryLabel="Actualizar resumen" onRetry={retry} />
        </div>
      )}
      {!loading && summary.history === false && (
        <section className="hoy-empty" aria-labelledby="hoy-empty-title">
          <h2 id="hoy-empty-title">Empieza a entrenar</h2>
          <p>Tu resumen aparecerá aquí cuando registres tu primera sesión</p>
          <ButtonLink variant="primary" href="/app/entreno?segmento=rutinas">Crear tu primera rutina</ButtonLink>
        </section>
      )}
    </div>
  );
}
