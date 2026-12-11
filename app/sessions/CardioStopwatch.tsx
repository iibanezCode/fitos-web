"use client";
export function CardioStopwatch({onManual}: {onManual: () => void}) {
 return <section className="sessions cardio-stopwatch" aria-label="Cronómetro de cardio">
  <p className="cardio-muted">El cronómetro todavía no está disponible. Mientras tanto, apunta tu cardio con el formulario manual.</p>
  <button type="button" onClick={onManual}>Usar el formulario manual</button>
 </section>;
}
