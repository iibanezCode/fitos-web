export const formatFigure = (value: number, unit: string | null) => `${new Intl.NumberFormat('es-ES', { useGrouping: 'always', maximumFractionDigits: 2 }).format(value)}${unit ? ' ' + unit : ''}`;
export const formatDate = (date: string) => { const [y, m, d] = date.split('-'); return `${d}/${m}/${y}`; };
export const formatRange = (range: { from: string; to: string }) => `del ${formatDate(range.from)} al ${formatDate(range.to)}`;
export const formatTimestamp = (timestamp: string, timeZone: string) => new Intl.DateTimeFormat('es-ES', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(timestamp));
