// Figures of the Hoy cards. Spanish groups only from five digits by default; the cards always group
// («1.480 de 2.180 kcal»), in whole units.
const whole = new Intl.NumberFormat('es-ES', {useGrouping: 'always', maximumFractionDigits: 0});

/** A whole number with the thousands dot: 1480 → «1.480». */
export const grouped = (value: number) => whole.format(Math.round(value) || 0);

/** «N sesión» or «N sesiones». */
export const sessions = (count: number) => `${count} ${count === 1 ? 'sesión' : 'sesiones'}`;
