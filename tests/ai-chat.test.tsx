import { expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { Messages } from '../app/assistant/Messages';
import type { AssistantMessage } from '../app/assistant/types';

const base: AssistantMessage = { id: 'm1', role: 'assistant', text: 'Aquí están tus datos', range: null, facts: [], sources: [], refusal: null, action: null };
it('a_workout_question_is_answered_with_figures_and_range', () => {
  render(<Messages messages={[{ ...base, range: { from: '2026-12-01', to: '2026-12-08' }, facts: [{ label: 'Sesiones', value: 8, unit: 'sesiones' }], sources: [{ kind: 'workout', id: 'w1' }, { kind: 'workout', id: 'w2' }] }]} />);
  expect(screen.getByText('del 01/12/2026 al 08/12/2026')).toBeTruthy();
  expect(screen.getByText('8 sesiones')).toBeTruthy();
  expect(within(screen.getByLabelText('Fuentes')).getAllByText('Entreno')).toHaveLength(2);
});
it('figures_and_sources_are_rebuilt_on_the_server', () => {
  const { container } = render(<Messages messages={[{ ...base, text: '<b>99</b> [enlace](https://example.test) https://example.test', facts: [{ label: 'Real', value: 1, unit: null }], sources: [{ kind: 'workout', id: 'w1' }, { kind: 'workout', id: 'w1' }] }]} />);
  expect(screen.getByText(/<b>99<\/b>/)).toBeTruthy();
  expect(container.querySelector('.assistant-message a, .assistant-message b, .assistant-message img')).toBeNull();
  expect(screen.getByText('1')).toBeTruthy();
  expect(within(screen.getByLabelText('Fuentes')).getAllByText('Entreno')).toHaveLength(2);
});
it('figures_follow_the_es_es_rules', () => {
  render(<Messages messages={[{ ...base, text: 'Almendras', facts: [{ label: 'Almendras', value: 1234.5, unit: 'kcal' }], range: { from: '2026-12-08', to: '2026-12-08' }, sources: [{ kind: 'nutrition_day', date: '2026-12-08' }] }]} />);
  expect(screen.getByText('1.234,5 kcal')).toBeTruthy();
  expect(screen.getByText('del 08/12/2026 al 08/12/2026')).toBeTruthy();
  expect(screen.getByText('Nutrición · 08/12/2026')).toBeTruthy();
  expect(screen.getAllByText('Almendras')).toHaveLength(2);
});
