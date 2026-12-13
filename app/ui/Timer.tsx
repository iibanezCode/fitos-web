import { cx } from "./classes";
import "./ui.css";
import type { TimerState } from "./variants";

const STATE_TEXT: Record<TimerState, string> = { running: "En marcha", paused: "En pausa", idle: "Sin iniciar" };

/**
 * A carved timer (DESIGN.md «Page structure»): the state in text, with a static dot while it
 * runs (no pulse, «Motion»), and the time in Fraunces with tabular figures. The caller formats the time.
 */
export function Timer({ label, time, state }: { label: string; time: string; state: TimerState }) {
  return (
    <div className={cx("ui-timer", `ui-timer--${state}`)}>
      <p className="ui-timer-state">
        {state === "running" && <span className="ui-timer-dot" aria-hidden="true" />}
        {STATE_TEXT[state]}
      </p>
      <p className="ui-timer-time" role="timer" aria-label={label}>
        {time}
      </p>
    </div>
  );
}
