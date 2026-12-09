import { expect, it } from 'vitest';
import { formatDate, formatFigure, formatRange, formatTimestamp } from '../app/assistant/format';
it('the_format_helpers_use_es_es_rules', () => {
  expect(formatFigure(1234.5, 'kcal')).toBe('1.234,5 kcal');
  expect(formatFigure(1940, 'g')).toBe('1.940 g');
  expect(formatFigure(1.235, null)).toBe('1,24');
  expect(formatDate('2026-12-08')).toBe('08/12/2026');
  expect(formatDate('2026-01-01')).toBe('01/01/2026');
  expect(formatRange({ from: '2026-12-01', to: '2026-12-08' })).toBe('del 01/12/2026 al 08/12/2026');
  expect(formatTimestamp('2026-12-08T23:30:00Z', 'Europe/Madrid')).toBe('09/12/2026');
  expect(formatTimestamp('2026-12-08T23:30:00Z', 'UTC')).toBe('08/12/2026');
});
