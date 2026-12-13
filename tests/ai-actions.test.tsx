import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, cleanup, within } from '@testing-library/react';
import { ActionCard } from '../app/assistant/Messages';
import { assistant, AssistantError } from '../app/assistant/api';
import { AddFood } from '../app/nutrition/AddFood';
import { nutrition } from '../app/nutrition/api';
import { RoutineEditor } from '../app/routines/RoutineEditor';
import { routines } from '../app/routines/api';
import type { MealAction, RoutineAction } from '../app/assistant/types';

vi.mock('../app/account/ProfileProvider', () => ({ useProfile: () => ({ profile: { timezone: 'Europe/Madrid' } }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const food = { id: 'f1', name: 'Yogur', basis: 'g' as const, serving_size: null, source: 'manual', kcal: 80, protein: 5, carbs: 7, fat: 3, fiber: null };
const meal: MealAction = { id: 'm/1', type: 'log_meal', status: 'pending', payload: { date: '2026-12-08', meal_id: 'breakfast', entries: [{ food_id: 'f1', name: 'Yogur', quantity: 150, unit: 'g', kcal: 120, protein: 7.5, carbs: 10.5, fat: 4.5, fiber: null }], unmatched: ['Fruta sin identificar'] } };
const routine: RoutineAction = { id: 'r1', type: 'create_routine', status: 'pending', payload: { name: 'Fuerza', exercises: [{ exercise_id: 'e1', name: 'Sentadilla', sets: 3, reps: 8 }], rejected: ['Ejercicio desconocido'] } };
function nutritionReads(entries: unknown[] = []) {
  vi.spyOn(nutrition, 'meals').mockResolvedValue([{ id: 'breakfast', name: 'Desayuno', position: 0 }]);
  vi.spyOn(nutrition, 'foods').mockResolvedValue([food]);
  vi.spyOn(nutrition, 'day').mockResolvedValue({ date: meal.payload.date, readonly: false, meals: [{ meal_id: 'breakfast', name: 'Desayuno', entries: entries as never[] }], totals: null, target: null, remaining: null });
}
it('revisar_opens_the_owning_screen_prefilled', async () => {
  vi.spyOn(assistant, 'getAction').mockImplementation(async id => id === meal.id ? meal : routine);
  render(<ActionCard value={meal} />);
  expect(screen.getByRole('link', { name: 'Revisar' }).getAttribute('href')).toBe('/app/nutricion/anadir?ai_action=m%2F1');
  cleanup(); nutritionReads();
  render(<AddFood actionId={meal.id} />);
  expect(await screen.findByDisplayValue('150')).toBeTruthy();
  expect(screen.getByText(/Fruta sin identificar/)).toBeTruthy();
  cleanup(); render(<RoutineEditor actionId={routine.id} />);
  expect(await screen.findByDisplayValue('Fuerza')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar a objetivos' }));
  expect(screen.getByLabelText('Series de Sentadilla')).toHaveProperty('value', '3');
  expect(screen.getByText(/Ejercicio desconocido/)).toBeTruthy();
});
it('saving_accepts_and_discarding_writes_nothing', async () => {
  vi.spyOn(assistant, 'getAction').mockResolvedValue(meal);
  const discard = vi.spyOn(assistant, 'discardAction').mockResolvedValue();
  const accept = vi.spyOn(assistant, 'acceptAction').mockResolvedValue();
  const create = vi.spyOn(nutrition, 'createEntry').mockResolvedValue({ id: 'saved1', date: meal.payload.date, meal_id: 'breakfast', name: 'Yogur', source: 'food', quantity: 150, unit: 'g', kcal: 120, protein: 7.5, carbs: 10.5, fat: 4.5, fiber: null });
  nutritionReads();
  render(<AddFood actionId={meal.id} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Guardar en el día' }));
  await waitFor(() => expect(accept).toHaveBeenCalledWith(meal.id, 'saved1'));
  expect(create).toHaveBeenCalledWith({ date: meal.payload.date, meal_id: 'breakfast', food_id: 'f1', quantity: 150, unit: 'g' });
  cleanup();
  render(<ActionCard value={meal} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Descartar' }));
  fireEvent.click(within(screen.getByRole('dialog', { name: '¿Descartar esta propuesta?' })).getByRole('button', { name: 'Descartar' }));
  await waitFor(() => expect(discard).toHaveBeenCalledWith(meal.id));
  expect(create).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('link', { name: 'Revisar' })).toBeNull();
  vi.unstubAllGlobals();
});
it('a_resolved_action_is_not_resolved_again', async () => {
  const terminal: RoutineAction = { ...routine, status: 'accepted' };
  vi.spyOn(assistant, 'getAction').mockResolvedValue(terminal);
  const create = vi.spyOn(routines, 'create');
  render(<RoutineEditor actionId={routine.id} />);
  expect(await screen.findByText('Esta propuesta ya está guardada.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Guardar rutina' })).toBeNull();
  expect(create).not.toHaveBeenCalled();
  cleanup(); render(<ActionCard value={terminal} />);
  expect(screen.getByText('Guardada')).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Revisar' })).toBeNull();
});
it('missing_food_stays_out_of_the_review_queue', async () => {
  vi.spyOn(assistant, 'getAction').mockResolvedValue(meal);
  nutritionReads();
  vi.mocked(nutrition.foods).mockResolvedValue([]);
  const create = vi.spyOn(nutrition, 'createEntry');
  render(<AddFood actionId={meal.id} />);
  expect(await screen.findByText(/Sin identificar o no disponible/)).toHaveProperty('textContent', expect.stringContaining('Yogur'));
  expect(screen.queryByRole('button', { name: 'Guardar en el día' })).toBeNull();
  expect(create).not.toHaveBeenCalled();
});
it('reload_requires_reconciliation_and_does_not_duplicate_a_saved_entry', async () => {
  const two: MealAction = { ...meal, payload: { ...meal.payload, entries: [meal.payload.entries[0], { ...meal.payload.entries[0], quantity: 200 }] } };
  vi.spyOn(assistant, 'getAction').mockResolvedValue(two);
  nutritionReads([{ id: 'existing', name: 'Yogur', source: 'food', quantity: 200, unit: 'g', kcal: 160, protein: 10, carbs: 14, fat: 6, fiber: null }]);
  const create = vi.spyOn(nutrition, 'createEntry').mockResolvedValue({ id: 'new', date: meal.payload.date, meal_id: 'breakfast', name: 'Yogur', source: 'food', quantity: 150, unit: 'g', kcal: 120, protein: 7.5, carbs: 10.5, fat: 4.5, fiber: null });
  const accept = vi.spyOn(assistant, 'acceptAction').mockResolvedValue();
  render(<AddFood actionId={meal.id} />);
  expect(await screen.findByText(/Hay entradas que podrían estar guardadas/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Guardar en el día' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Ya está guardada' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Guardar en el día' }));
  await waitFor(() => expect(accept).toHaveBeenCalledWith(meal.id, 'new'));
  expect(create).toHaveBeenCalledTimes(1);
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ quantity: 150 }));
});
it('action_client_validates_payloads_errors_and_mutation_bodies', async () => {
  const response = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;
  const fetcher = vi.fn().mockResolvedValueOnce(response(meal)).mockResolvedValueOnce({ ok: true, status: 204 }).mockResolvedValueOnce({ ok: true, status: 204 });
  vi.stubGlobal('fetch', fetcher);
  expect(await assistant.getAction('m/1')).toEqual(meal);
  await assistant.discardAction('m/1');
  await assistant.acceptAction('m/1', 'saved1');
  expect(fetcher.mock.calls.map(call => call[0])).toEqual(['/api/ai/actions/m%2F1', '/api/ai/actions/m%2F1/discard', '/api/ai/actions/m%2F1/accepted']);
  expect(fetcher.mock.calls[2][1]).toMatchObject({ method: 'POST', credentials: 'same-origin', body: JSON.stringify({ resource_id: 'saved1' }) });
  for (const status of [401, 403, 404, 409]) {
    fetcher.mockResolvedValueOnce(response({ error: { code: status === 409 ? 'already_resolved' : 'error' } }, status));
    await expect(assistant.getAction('m/1')).rejects.toMatchObject({ status, code: status === 409 ? 'already_resolved' : 'error' } satisfies Partial<AssistantError>);
  }
  fetcher.mockResolvedValueOnce(response({ ...meal, payload: { ...meal.payload, entries: [{ ...meal.payload.entries[0], quantity: '150' }] } }));
  await expect(assistant.getAction('m/1')).rejects.toMatchObject({ code: 'unexpected_error' });
});
it('routine_response_without_id_keeps_the_duplicate_warning_and_does_not_accept', async () => {
  vi.spyOn(assistant, 'getAction').mockResolvedValue(routine);
  const accept = vi.spyOn(assistant, 'acceptAction');
  vi.spyOn(routines, 'create').mockResolvedValue({ name: 'Fuerza', exercises: [] });
  render(<RoutineEditor actionId={routine.id} />);
  await screen.findByDisplayValue('Fuerza');
  fireEvent.click(screen.getByRole('button', { name: 'Continuar a objetivos' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continuar a revisar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Guardar rutina' }));
  expect(await screen.findByText(/Comprueba la lista de rutinas/)).toBeTruthy();
  expect(screen.queryByText(/Rutina guardada/)).toBeNull();
  expect(accept).not.toHaveBeenCalled();
});
