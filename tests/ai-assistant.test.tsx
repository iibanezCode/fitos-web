import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Assistant } from '../app/assistant/Assistant';
import { TopBar } from '../app/shell/TopBar';
import { destinations, tabForPath, titleForPath } from '../app/shell/destinations';
import { readCss } from './style-helper';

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
  expect(screen.getByText('El asistente está desactivado en este entorno. Cuando esté activado podrás iniciar una conversación desde aquí.')).toBeTruthy();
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
  const trigger = screen.getByRole('button', { name: 'Eliminar' });
  fireEvent.click(trigger);
  const dialog = screen.getByRole('dialog'); expect(within(dialog).getByText('¿Eliminar conversación?')).toBeTruthy();
  expect(dialog.contains(document.activeElement)).toBe(true);
  fireEvent.keyDown(dialog, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(document.activeElement).toBe(trigger); expect(fetcher).toHaveBeenCalledTimes(3);
  fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
  expect(fetcher).toHaveBeenCalledTimes(3); expect(document.activeElement).toBe(trigger);
  fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
  await waitFor(() => expect(screen.queryByText('Primera')).toBeNull());
  expect(fetcher.mock.calls[3][0]).toBe('/api/ai/conversations/c1');
  expect(fetcher.mock.calls[3][1].method).toBe('DELETE');
  const second = vi.fn().mockResolvedValueOnce(status).mockResolvedValueOnce(response([conversation('c2', 'Segunda')])).mockResolvedValueOnce(response({ error: { code: 'not_found' } }, 404));
  vi.stubGlobal('fetch', second);
  render(<Assistant />); await screen.findByText('Segunda');
  fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
  await waitFor(() => expect(screen.queryByText('Segunda')).toBeNull());
  expect(second.mock.calls[2][1].method).toBe('DELETE');
});
it('a_medical_question_gets_the_constant_refusal', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(status).mockResolvedValueOnce(response([])).mockResolvedValueOnce(response({ id: 'c1' }, 201)).mockResolvedValueOnce(response({ message: { ...reply, text: 'No puedo dar consejo médico.', refusal: 'medical', facts: [{ label: 'Oculto', value: 1, unit: null }], sources: [{ kind: 'workout', id: 'w1' }], action: { id: 'a1' } } })).mockResolvedValueOnce(response([])); vi.stubGlobal('fetch', fetcher);
  render(<Assistant />); await screen.findByText('Conversaciones'); fireEvent.change(screen.getByLabelText('Tu mensaje'), { target: { value: '¿Es grave?' } }); fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  expect(await screen.findByText('No puedo dar consejo médico.')).toBeTruthy(); expect(screen.queryByText('Oculto')).toBeNull(); expect(screen.queryByText('Entreno')).toBeNull();
});
it('only_one_turn_runs_per_conversation', async () => {
  let release!: (value: Response) => void; const pending = new Promise<Response>(resolve => { release = resolve; });
  const fetcher = vi.fn().mockResolvedValueOnce(status).mockResolvedValueOnce(response([])).mockResolvedValueOnce(response({ id: 'c1' }, 201)).mockReturnValueOnce(pending); vi.stubGlobal('fetch', fetcher);
  render(<Assistant />); await screen.findByText('Conversaciones'); fireEvent.change(screen.getByLabelText('Tu mensaje'), { target: { value: 'Hola' } }); fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  expect(await screen.findByRole('status')).toHaveProperty('textContent', expect.stringContaining('Estoy preparando'));
  expect(screen.getByRole('button', { name: 'Enviar' })).toHaveProperty('disabled', true);
  expect(screen.getByRole('button', { name: 'Nueva conversación' })).toHaveProperty('disabled', true);
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' })); expect(fetcher.mock.calls.filter(call => String(call[0]).endsWith('/messages'))).toHaveLength(1);
  release(response({ error: { code: 'turn_in_progress' } }, 409));
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('Ya hay una respuesta en curso'));
  expect(screen.getByLabelText('Tu mensaje')).toHaveProperty('value', 'Hola');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar' })).toHaveProperty('disabled', false));
  fetcher.mockResolvedValueOnce(response({ error: { code: 'not_found' } }, 404));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Esa conversación ya no existe');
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
  const css = readCss('app/shell/shell.css');
  for (const feature of ['(min-width: 768px)', '(min-width: 1024px)']) expect(css.atRules.some((query) => query.startsWith('@media') && query.includes(feature)), feature).toBe(true);
  expect(css.rules('.top-bar', { match: 'exact' })).not.toContainEqual({ visibility: 'hidden' });
  expect(css.rules('.focused-top-bar:not(.has-back)', { match: 'exact' })).toContainEqual({ display: 'none' });
  expect(css.rules('.focused-top-bar.has-back > :not(.back-link), .focused-top-bar.has-back .top-bar-actions', { match: 'exact' })).toContainEqual({ display: 'none' });
  expect(css.rules('.profile-entry', { match: 'mentions' })).not.toContainEqual(expect.objectContaining({ display: 'none' }));
  expect(css.find('.assistant-entry', { match: 'mentions' }).filter((rule) => rule.selectors.some((selector) => selector.endsWith('.assistant-entry'))).map((rule) => rule.props)).not.toContainEqual(expect.objectContaining({ display: 'none' }));
});
it('the_top_bar_button_stays_visible_when_the_assistant_is_off', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(off)); render(<><TopBar pathname="/app/asistente" focused={false} /><Assistant /></>);
  expect(await screen.findByText('Asistente desactivado')).toBeTruthy(); expect(screen.getByRole('link', { name: 'Asistente' })).toBeTruthy(); expect(screen.getByRole('button', { name: 'Enviar' })).toHaveProperty('disabled', true);
});
// ---- nature-overhaul T11: below 768 px the conversation list is its own view (mockup 05) ----
it('the_conversation_list_is_its_own_view_on_mobile', async () => {
  const fetcher = vi.fn((url: string) => Promise.resolve(url === '/api/ai/status' ? status : url === '/api/ai/conversations' ? response([conversation('c1', 'Uno'), conversation('c2', 'Dos')]) : response({ id: 'c2', messages: [{ ...reply, text: 'Hola de nuevo' }] })));
  vi.stubGlobal('fetch', fetcher);
  const { container } = render(<Assistant />);
  await screen.findByText('Uno');
  const layout = container.querySelector('.assistant-layout') as HTMLElement;
  const list = screen.getByRole('complementary', { name: 'Conversaciones' });
  const toggle = screen.getByRole('button', { name: 'Conversaciones' });
  expect(layout.dataset.view).toBe('chat');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(toggle.getAttribute('aria-controls')).toBe(list.id);
  // Conversaciones opens the list and moves focus to Volver; Volver returns to the chat.
  fireEvent.click(toggle);
  expect(layout.dataset.view).toBe('list');
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Volver' })));
  fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
  expect(layout.dataset.view).toBe('chat');
  await waitFor(() => expect(document.activeElement).toBe(toggle));
  // Choosing a conversation returns to the chat with it open.
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole('button', { name: /Dos/ }));
  expect(layout.dataset.view).toBe('chat');
  expect(await screen.findByText('Hola de nuevo')).toBeTruthy();
  await waitFor(() => expect(document.activeElement).toBe(toggle));
  expect(screen.getByRole('button', { name: /Dos/ }).getAttribute('aria-current')).toBe('true');
  // Nueva conversación from the list also returns to the chat.
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole('button', { name: 'Nueva conversación' }));
  expect(layout.dataset.view).toBe('chat');
  expect(await screen.findByText('¿En qué puedo ayudarte?')).toBeTruthy();
  // Only below 768 px does one pane hide the other; from 768 px the two show and the toggles hide.
  const css = readCss('app/assistant/assistant.css');
  expect(css.rules('.assistant-layout[data-view="chat"] .assistant-conversations, .assistant-layout[data-view="list"] .assistant-chat', { media: '(max-width: 767px)', match: 'exact' })).toContainEqual({ display: 'none' });
  expect(css.find('.assistant-layout[data-view="chat"] .assistant-conversations', { match: 'mentions' }).every((rule) => rule.media.some((query) => query.includes('(max-width: 767px)')))).toBe(true);
  expect(css.rules('.assistant-only-mobile', { media: '(min-width: 768px)', match: 'exact' })).toContainEqual({ display: 'none' });
  expect(css.rules('.assistant-layout', { media: '(min-width: 768px)', match: 'exact' })).toContainEqual(expect.objectContaining({ 'grid-template-columns': 'minmax(13rem, 17rem) minmax(0, 1fr)' }));
});
