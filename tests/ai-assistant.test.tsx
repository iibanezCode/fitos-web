import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Assistant } from '../app/assistant/Assistant';
import { TopBar } from '../app/shell/TopBar';
import { destinations, tabForPath, titleForPath } from '../app/shell/destinations';
import { readFileSync } from 'node:fs';

vi.mock('../app/account/ProfileProvider', () => ({ useProfile: () => ({ profile: { timezone: 'Europe/Madrid' } }) }));
const response = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;
const status = response({ enabled: true, provider: 'openai', configured: true });
const off = response({ enabled: false, provider: null, configured: false });
const conversation = (id: string, title: string, date = '2026-12-08T23:30:00Z') => ({ id, title, last_message_at: date });
const reply = { id: 'm1', role: 'assistant', text: 'Respuesta', range: null, facts: [], sources: [], refusal: null, action: null };
beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); });
afterEach(() => vi.unstubAllGlobals());
it('with_the_flag_off_every_assistant_route_is_refused', async () => {
  const fetcher = vi.fn().mockResolvedValue(off); vi.stubGlobal('fetch', fetcher);
  render(<Assistant />);
  expect(await screen.findByText('Asistente desactivado')).toBeTruthy();
  expect(screen.getByLabelText('Tu mensaje')).toHaveProperty('disabled', true);
  expect(screen.getByRole('button', { name: 'Enviar' })).toHaveProperty('disabled', true);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0][0]).toBe('/api/ai/status');
});
it('a_403_assistant_disabled_answer_switches_to_the_off_state', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(status).mockResolvedValueOnce(response([], 200)).mockResolvedValueOnce(response({ id: 'c1' }, 201)).mockResolvedValueOnce(response({ error: { code: 'assistant_disabled' } }, 403)); vi.stubGlobal('fetch', fetcher);
  render(<Assistant />);
  await screen.findByText('Conversaciones');
  fireEvent.change(screen.getByLabelText('Tu mensaje'), { target: { value: 'Hola' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  expect(await screen.findByText('Asistente desactivado')).toBeTruthy();
  expect(screen.getByLabelText('Tu mensaje')).toHaveProperty('value', 'Hola');
  expect(fetcher).toHaveBeenCalledTimes(4);
});
it('the_degraded_state_is_announced_and_the_draft_kept', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(status).mockResolvedValueOnce(response([])).mockResolvedValueOnce(response({ id: 'c1' }, 201)).mockResolvedValueOnce(response({ degraded: { code: 'provider_unavailable', message: 'Servicio no disponible' } })).mockResolvedValueOnce(response({ message: reply })).mockResolvedValueOnce(response([conversation('c1', 'Hola')])); vi.stubGlobal('fetch', fetcher);
  render(<Assistant />); await screen.findByText('Conversaciones');
  fireEvent.change(screen.getByLabelText('Tu mensaje'), { target: { value: 'Hola' } }); fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('Servicio no disponible'));
  expect(screen.getByLabelText('Tu mensaje')).toHaveProperty('value', 'Hola');
  expect(screen.queryByText('Tú')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(await screen.findByText('Respuesta')).toBeTruthy();
  expect(fetcher.mock.calls.filter(call => call[0] === '/api/ai/conversations').length).toBe(3);
});
it('conversations_are_listed_newest_first_with_a_title', async () => {
  const rows = [conversation('c3', 'Tres'), conversation('c2', 'Dos'), conversation('c1', 'Uno')];
  const fetcher = vi.fn().mockResolvedValueOnce(status).mockResolvedValueOnce(response(rows)).mockResolvedValueOnce(response({ id: 'c4' }, 201)).mockResolvedValueOnce(response({ message: reply })).mockResolvedValueOnce(response([conversation('c4', 'Nuevo'), ...rows])); vi.stubGlobal('fetch', fetcher);
  render(<Assistant />); await screen.findByText('Tres');
  expect(screen.getAllByRole('button', { name: /Tres|Dos|Uno/ }).map(x => x.querySelector('span')?.textContent)).toEqual(['Tres', 'Dos', 'Uno']);
  expect(screen.getAllByText('09/12/2026')).toHaveLength(3);
  fireEvent.change(screen.getByLabelText('Tu mensaje'), { target: { value: 'Nuevo' } }); fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  await screen.findByText('Respuesta');
  expect(fetcher.mock.calls[2][0]).toBe('/api/ai/conversations');
  expect(fetcher.mock.calls[3][0]).toBe('/api/ai/conversations/c4/messages');
});
it('deleting_a_conversation_asks_for_confirmation', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(status).mockResolvedValueOnce(response([conversation('c1', 'Primera')])).mockResolvedValueOnce(response({ id: 'c1', messages: [] })).mockResolvedValueOnce({ ok: true, status: 204 }); vi.stubGlobal('fetch', fetcher);
  render(<Assistant />); await screen.findByText('Primera');
  fireEvent.click(screen.getByRole('button', { name: /Primera/ })); await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(3));
  fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
  const dialog = screen.getByRole('dialog'); expect(within(dialog).getByText('¿Eliminar conversación?')).toBeTruthy();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' })); expect(fetcher).toHaveBeenCalledTimes(3);
  fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
  await waitFor(() => expect(screen.queryByText('Primera')).toBeNull());
  expect(fetcher.mock.calls[3][0]).toBe('/api/ai/conversations/c1');
  expect(fetcher.mock.calls[3][1].method).toBe('DELETE');
});
it('a_medical_question_gets_the_constant_refusal', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(status).mockResolvedValueOnce(response([])).mockResolvedValueOnce(response({ id: 'c1' }, 201)).mockResolvedValueOnce(response({ message: { ...reply, text: 'No puedo dar consejo médico.', refusal: 'medical', facts: [{ label: 'Oculto', value: 1, unit: null }], sources: [{ kind: 'workout', id: 'w1' }], action: { id: 'a1' } } })).mockResolvedValueOnce(response([])); vi.stubGlobal('fetch', fetcher);
  render(<Assistant />); await screen.findByText('Conversaciones'); fireEvent.change(screen.getByLabelText('Tu mensaje'), { target: { value: '¿Es grave?' } }); fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  expect(await screen.findByText('No puedo dar consejo médico.')).toBeTruthy(); expect(screen.queryByText('Oculto')).toBeNull(); expect(screen.queryByText('Entreno')).toBeNull();
});
it('only_one_turn_runs_per_conversation', async () => {
  let release!: (value: Response) => void; const pending = new Promise<Response>(resolve => { release = resolve; });
  const fetcher = vi.fn().mockResolvedValueOnce(status).mockResolvedValueOnce(response([])).mockResolvedValueOnce(response({ id: 'c1' }, 201)).mockReturnValueOnce(pending).mockResolvedValueOnce(response([])); vi.stubGlobal('fetch', fetcher);
  render(<Assistant />); await screen.findByText('Conversaciones'); fireEvent.change(screen.getByLabelText('Tu mensaje'), { target: { value: 'Hola' } }); fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  expect(await screen.findByRole('status')).toHaveProperty('textContent', expect.stringContaining('Estoy preparando'));
  expect(screen.getByRole('button', { name: 'Enviar' })).toHaveProperty('disabled', true);
  expect(screen.getByRole('button', { name: 'Nueva conversación' })).toHaveProperty('disabled', true);
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' })); expect(fetcher.mock.calls.filter(call => String(call[0]).endsWith('/messages'))).toHaveLength(1);
  release(response({ error: { code: 'turn_in_progress' } }, 409));
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('Ya hay una respuesta en curso'));
  expect(screen.getByLabelText('Tu mensaje')).toHaveProperty('value', 'Hola');
});
it('the_top_bar_button_opens_asistente', () => {
  render(<TopBar pathname="/app/asistente" focused={false} />);
  expect(screen.getByRole('link', { name: 'Asistente' }).getAttribute('href')).toBe('/app/asistente');
  expect(screen.getByRole('link', { name: 'Perfil y ajustes' })).toBeTruthy();
  expect(titleForPath('/app/asistente')).toBe('Asistente'); expect(tabForPath('/app/asistente')).toBeUndefined(); expect(destinations).toHaveLength(4);
  expect(fetch).not.toHaveBeenCalled();
});
it('the_top_bar_stays_visible_from_390_to_1280_px', () => {
  const css = readFileSync('app/shell/shell.css', 'utf8');
  expect(css).toContain('(min-width: 768px)'); expect(css).toContain('(min-width: 1024px)');
  expect(css).not.toContain('.top-bar { visibility: hidden; }');
  expect(css).toContain('.top-bar > span, .top-bar .profile-entry, .focused-top-bar { display: none; }');
  expect(css).not.toMatch(/\.assistant-entry\s*\{[^}]*display:\s*none/);
});
it('the_top_bar_button_stays_visible_when_the_assistant_is_off', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(off)); render(<><TopBar pathname="/app/asistente" focused={false} /><Assistant /></>);
  expect(await screen.findByText('Asistente desactivado')).toBeTruthy(); expect(screen.getByRole('link', { name: 'Asistente' })).toBeTruthy(); expect(screen.getByRole('button', { name: 'Enviar' })).toHaveProperty('disabled', true);
});
