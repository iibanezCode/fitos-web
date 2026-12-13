import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ActionCard, Messages } from '../app/assistant/Messages';
import { assistant } from '../app/assistant/api';
import type { MealAction } from '../app/assistant/types';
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

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const proposal: MealAction = { id: 'm1', type: 'log_meal', status: 'pending', payload: { date: '2026-12-08', meal_id: 'breakfast', entries: [{ food_id: 'f1', name: 'Yogur', quantity: 150, unit: 'g', kcal: 120, protein: 7.5, carbs: 10.5, fat: 4.5, fiber: null }], unmatched: [] } };
it('descartar_asks_with_a_confirmation_dialog', async () => {
  const confirm = vi.fn(() => true);
  vi.stubGlobal('confirm', confirm);
  vi.spyOn(assistant, 'getAction').mockResolvedValue(proposal);
  const discard = vi.spyOn(assistant, 'discardAction').mockResolvedValue();
  render(<ActionCard value={proposal} />);
  const card = screen.getByRole('region', { name: 'Acción propuesta' });
  const opener = await within(card).findByRole('button', { name: 'Descartar' });
  fireEvent.click(opener);
  const dialog = screen.getByRole('dialog', { name: '¿Descartar esta propuesta?' });
  expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeTruthy();
  expect(within(dialog).getByRole('button', { name: 'Descartar' })).toBeTruthy();
  expect(discard).not.toHaveBeenCalled();
  // Cancelling keeps the proposal and returns focus to Descartar.
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(discard).not.toHaveBeenCalled();
  expect(within(card).getByRole('link', { name: 'Revisar' })).toBeTruthy();
  expect(document.activeElement).toBe(within(card).getByRole('button', { name: 'Descartar' }));
  // Confirming discards it.
  fireEvent.click(within(card).getByRole('button', { name: 'Descartar' }));
  fireEvent.click(within(screen.getByRole('dialog', { name: '¿Descartar esta propuesta?' })).getByRole('button', { name: 'Descartar' }));
  await waitFor(() => expect(discard).toHaveBeenCalledTimes(1));
  expect(discard).toHaveBeenCalledWith('m1');
  expect(await within(card).findByText('Descartada')).toBeTruthy();
  expect(within(card).queryByRole('link', { name: 'Revisar' })).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(confirm).not.toHaveBeenCalled();
});
