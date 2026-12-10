# T01 fitos-web: acciones del ciclo de vida en el detalle de la rutina y vista de archivadas

## Auditoría

Base de integración `b18a195260c9040136619d1d21050c460e2a5c97` (rama `develop` de fitos-web); propose `05-routine-lifecycle` congelada en `58d57a5fdea20feeed01cc1b65e01b4d7a5cb3b2`. Casos asignados: RTN-010 (modificado), RTN-011, RTN-013, RTN-014, RTN-017, RTN-018 y RTN-019; requisitos RTN-R02 (modificado) y RTN-R03. Contratos fijados en `9835081`: `routines-api` (sha256 `a85c1340…c973`) y `session-api` (sha256 `2d395362…cbde`). El backend T01 se implementa en paralelo; este plan solo depende del contrato y los tests web usan `vi.spyOn` sobre `routines`/`sessions` y `fetch` simulado, sin código de backend.

Código de partida comprobado en el repo:

- `app/routines/api.ts`: `call()` con CSRF en métodos no GET, `RoutineError(code,status)`, `routines.{exercises,list,get,create,update}` y `routineMessage`. No hay duplicar, archivar, restaurar ni eliminar, `list()` no admite `archived` y `types.ts` no tiene el campo `archived`.
- `app/routines/RoutineDetail.tsx`: cabecera con `Editar` (enlace) y `StartRoutine`; maneja 404/401/otros con «Volver a rutinas», «Iniciar sesión» y «Volver a cargar».
- `app/routines/RoutineList.tsx`: tarjetas con `Ver rutina` y `Empezar`, sin menú de desbordamiento; estados de carga, vacío y error.
- `app/sessions/StartRoutine.tsx` y `app/sessions/api.ts`: `SessionConflictError` se crea para cualquier 409 y `StartRoutine` lo trata siempre como `draft_exists`, abriendo `DraftSheet` con `draft=null`. Con el 409 `routine_archived` (session-api) eso mostraría una hoja errónea: hay que distinguir el código.
- `app/routines/RoutineEditor.tsx`: el error de guardado pasa por `routineMessage`, que no conoce el 409.
- Rutas existentes bajo `app/app/entreno/rutinas/`: `page.tsx` (redirige a `/app/entreno?segmento=rutinas`), `nueva`, `[id]`, `[id]/editar`. La lista vive en el segmento Rutinas de `/app/entreno`. El shell marca la pestaña Entreno por `tabForPath`, de modo que una ruta nueva bajo `/app/entreno/…` la mantiene activa.
- `contracts/` y `contracts.lock` están en `b8d757e`: hay que vendorizar los dos contratos nuevos. `.dockerignore`/Dockerfile no requieren cambios.
- `app/assistant/DeleteSheet.tsx` es un diálogo modal con trampa de foco, pero su texto y su clase (`assistant-delete`) son del asistente. `routines.css` ya define `.routine-discard` (diálogo modal de rutinas) que se reutiliza.
- `tests/design-gates.test.ts` valida `docs/design/concepts/<propose>/manifest.json` con `checkConcepts`.

## Decisiones locales

Acordadas con Igor (no se reabren): Duplicar, Archivar y Eliminar van en el detalle junto a Editar y Empezar; las tarjetas de la lista siguen sin menú de desbordamiento; la rutina archivada muestra solo Restaurar, Duplicar y Eliminar; archivar no pide confirmación; eliminar la pide y dice que las sesiones pasadas se conservan; al final de la lista hay un enlace «Rutinas archivadas» a una vista aparte con `GET /routines?archived=true`; duplicar abre la copia; el 409 `routine_archived` se muestra sin cambiar nada.

Locales de este plan (derivadas, ver suposiciones en el informe):

1. Ruta de la vista de archivadas: `/app/entreno/rutinas/archivadas`, página estática junto a `nueva` (tiene prioridad sobre `[id]`). Encabezado `Rutinas archivadas` y enlace «Volver a rutinas» a `/app/entreno?segmento=rutinas`.
2. El estado archivado viene de `archived` en `GET /routines/{id}`; si falta se trata como activa. Tras archivar o restaurar el detalle sigue en la misma ruta y cambia sus acciones con la respuesta de la API; un `role="status"` anuncia «Rutina archivada» o «Rutina restaurada». Tras eliminar (204) se navega con `router.push('/app/entreno?segmento=rutinas')`. Tras duplicar (201) se navega a `/app/entreno/rutinas/<id de la copia>`; si la respuesta no trae `id` se muestra el error genérico.
3. Restaurar se ofrece en el detalle (no en las tarjetas de la vista de archivadas, que solo llevan `Ver rutina`, para respetar «sin menú en las tarjetas»). La rutina restaurada desaparece de la vista de archivadas al volver a ella y aparece en la lista.
4. Un `409 routine_archived` (Empezar desde un detalle o tarjeta desfasados, o Guardar en el editor) muestra «Esta rutina está archivada. Restáurala para editarla o empezarla.» en un `role="alert"` y no cambia ni navega ni abre la hoja de sesión en curso. El editor, si carga una rutina con `archived: true`, muestra ese mismo mensaje con enlace al detalle en vez del formulario.
5. Un 404 durante cualquier acción muestra «Rutina no encontrada» con el enlace «Volver a rutinas»; otros errores muestran el mensaje genérico de `routineMessage` y dejan el estado intacto. Una sola acción a la vez (`busy` + ref anti doble envío, como `StartRoutine`).
6. El enlace «Rutinas archivadas» se muestra también con la lista vacía (puede haber archivadas) y no en los estados de carga y error.

## Dependencia de diseño

Se acordó un concepto de diseño (detalle con acciones + vista Archivadas, más el diálogo de eliminar) que debe registrarse en `fitos-docs/DESIGN.md` `generatedConcepts` como se hizo con 10bc. **Aún no existe y este plan no lo genera.** La ubicación esperada, siguiendo 10bc, es `docs/design/concepts/05/concept-01.html` y `manifest.json` en fitos-web. Es dependencia de RTN-019 y de la fidelidad visual.

Secuencia propuesta: las fases `client`, `detail` y `archived-view` (lógica, marcado semántico, estilos con los tokens ya existentes) no dependen del concepto y pueden implementarse antes. La fase `layout` queda bloqueada hasta que el concepto exista y esté aceptado; en ella se ajusta CSS y marcado a lo dibujado, se añade la entrada al manifiesto y el test de puertas. Si el concepto llega antes de empezar, conviene hacerlo antes de `detail` para evitar rehacer estilos. El concepto no se incluye entre las rutas de la fase porque no lo escribe esta tarea; si en implementación no está presente, `layout` se detiene y se informa en vez de inventarlo. La entrada de `generatedConcepts` es de fitos-docs y queda fuera.

## Impacto y regresión

Sin migraciones ni escritura de datos persistidos en el cliente: no se guarda nada en `localStorage`, cookies ni IndexedDB (`changes_data: false` en todas las fases); la persistencia es la API. Regresión: tests existentes `routine-list`, `routine-editor`, `routine-a11y`, `draft-start`, `session-api`, `routines-api`, `shell`, `design-gates`; casos RTN-004, RTN-005, RTN-009 y SES-001 a SES-003. Cuidado con `routine-list.test.tsx`, que cuenta encabezados `h3` y el detalle `h2`: el enlace nuevo no es encabezado y el diálogo (con `h2`) solo existe abierto.

## Phase client

Objetivo: cliente tipado y contratos vendorizados.

- Copiar `routines-api.md` y `session-api.md` de `fitos-docs/contracts` en la revisión `9835081` a `contracts/`, y actualizar `contracts.lock` con revisión y sha256 de ambos.
- `types.ts`: `Routine` gana `archived?: boolean`.
- `api.ts`: `list(archived=false)` pide `routines` o `routines?archived=true`; `duplicate(id)`, `archive(id)`, `restore(id)` (POST `routines/{id}/<acción>`, devuelven `Routine` con `unwrap`) y `remove(id)` (DELETE, 204). `call` ya añade CSRF a métodos no GET y admite cuerpos vacíos y 204. `routineMessage` añade el 409 `routine_archived` (mensaje de la decisión 4); `sessionMessage` también.
- Tests: `routine_lifecycle_calls_use_the_contract_routes_with_csrf` (rutas, métodos, CSRF y, sin cuerpo, `?archived=true`, escape del id) y `the_routines_contract_is_vendored_at_the_proposal_revision` (lock y sha256 de los dos ficheros), en `tests/routines-api.test.ts`; `tests/session-api.test.ts` se amplía con el 409 `routine_archived` que no se confunde con `draft_exists`.

## Phase detail

Objetivo: acciones en el detalle (RTN-010, RTN-017, RTN-011, RTN-014, RTN-013).

- `RoutineDetail.tsx`: activa → `Editar`, `Empezar`, `Duplicar`, `Archivar`, `Eliminar`; archivada → `Restaurar`, `Duplicar`, `Eliminar` sin Editar ni Empezar. Barra de acciones `.routine-actions` con `flex-wrap`. Estado `busy`, mensaje de error y `role="status"` según las decisiones 2, 4 y 5.
- `RoutineDeleteDialog.tsx`: `<dialog>` modal reutilizando `.routine-discard`, con el patrón de foco de `DeleteSheet` (foco inicial en Cancelar, Tab atrapado, Escape cierra salvo ocupado, foco vuelve al disparador). Título «¿Eliminar la rutina «<nombre>»?», texto «Se eliminará definitivamente. Las sesiones pasadas se conservan.», botones `Cancelar` y `Eliminar rutina`. Cancelar o Escape no llaman a la API.
- `StartRoutine.tsx`: ante `SessionConflictError` con código `routine_archived` muestra el mensaje y no abre `DraftSheet`.
- `RoutineEditor.tsx`: mensaje del 409 y bloqueo si la rutina cargada está archivada (decisión 4).
- Tests en `tests/rtn-lifecycle.test.tsx` (con `vi.mock('next/navigation')` y `vi.spyOn` del cliente):
  - `the_detail_offers_the_actions_of_the_routine_state` (RTN-017 y RTN-010): detalle activo y archivado con sus botones exactos y ausencia de Editar/Empezar en el archivado; archivar llama a la API sin diálogo; Eliminar abre el diálogo con el texto de sesiones conservadas y no llama a `remove` hasta confirmar; Cancelar no la llama.
  - `archiving_and_restoring_switch_the_detail_state`: tras archivar y restaurar cambian las acciones y el estado anunciado.
  - `duplicating_calls_the_api_and_opens_the_copy` (RTN-011): `duplicate` con el id, `router.push` a la ruta de la copia; error y doble clic.
  - `deleting_calls_the_api_and_returns_to_the_list` (RTN-014): `remove` tras confirmar y `push` a la lista; 404 muestra «Rutina no encontrada»; fallo mantiene el detalle.
  - `an_archived_routine_error_is_shown_without_changes` (RTN-013): `fetch` simulado devuelve 409 `routine_archived` en `PUT` (editor) y en `POST /sessions/draft` (Empezar): se muestra el mensaje, no hay `push`, no se abre la hoja de sesión en curso y no se reintenta; el editor con `archived: true` no muestra el formulario.

## Phase archived-view

Objetivo: enlace y vista aparte (RTN-018).

- `RoutineList.tsx`: enlace `Rutinas archivadas` a `/app/entreno/rutinas/archivadas` tras la lista (decisión 6). Las tarjetas no cambian: `Ver rutina` y `Empezar`, sin menú.
- `ArchivedRoutines.tsx` y `app/app/entreno/rutinas/archivadas/page.tsx`: carga `routines.list(true)`; tarjetas con nombre, recuento y última sesión y `Ver rutina`, sin `Empezar`; estados de carga, vacío («No tienes rutinas archivadas»), error con «Volver a cargar» y sesión caducada.
- Tests: `archived_routines_have_their_own_view` (lista solo activas con el enlace al final; el enlace apunta a la vista; la vista pide `archived=true` y solo muestra archivadas; tras restaurar desde el detalle la vista ya no la lista y la lista sí); `routine_cards_have_no_overflow_menu_and_actions_live_in_the_detail` (RTN-010: las tarjetas no tienen botones Duplicar, Archivar, Eliminar ni de menú, `aria-haspopup`); `the_archived_view_handles_empty_error_and_missing_states`.

## Phase layout

Objetivo: fidelidad visual y tres anchos (RTN-019). Bloqueada por el concepto de diseño (ver arriba).

- Ajustar `routines.css`, el detalle, el diálogo y la vista al concepto aceptado: acciones alcanzables en móvil (envoltura con objetivos táctiles de 44 px), nada recortado, colores solo con tokens (claro y oscuro), diálogo contenido en el viewport.
- Añadir la entrada al `manifest.json` de `docs/design/concepts/05/` y el test `the_routine_lifecycle_screens_have_an_accepted_concept` en `design-gates.test.ts` (`checkConcepts` con la pantalla del concepto).
- `lifecycle_screens_work_at_three_widths` en `rtn-lifecycle.test.tsx` (aporte automático a RTN-019, como `recetas_and_its_editor_work_at_three_widths` en 10bc): inspecciona el CSS (reglas de `max-width`/`min-width`, sin anchos fijos mayores de 390 px, sin colores hexadecimales fuera de tokens, `flex-wrap` en acciones) y renderiza lista, detalle activo y archivado, diálogo y vista de archivadas comprobando que las acciones son alcanzables por rol. La verificación visual real a 1280, 768 y 390 px en claro y oscuro es manual y pertenece a la entrega.

## Verificación de casos

- RTN-010: `routine_cards_have_no_overflow_menu_and_actions_live_in_the_detail` y `the_detail_offers_the_actions_of_the_routine_state`; la comprobación manual queda para la entrega.
- RTN-011: `duplicating_calls_the_api_and_opens_the_copy` (contrato `routines-api`; el lado backend lo cubre su propia tarea).
- RTN-013: `an_archived_routine_error_is_shown_without_changes`.
- RTN-014: `deleting_calls_the_api_and_returns_to_the_list`.
- RTN-017: `the_detail_offers_the_actions_of_the_routine_state`.
- RTN-018: `archived_routines_have_their_own_view`.
- RTN-019: `lifecycle_screens_work_at_three_widths` y `the_routine_lifecycle_screens_have_an_accepted_concept`; la verificación visual en claro y oscuro es manual.
