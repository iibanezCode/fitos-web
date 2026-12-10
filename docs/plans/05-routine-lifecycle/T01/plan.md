# T01 fitos-web: acciones del ciclo de vida en el detalle de la rutina y vista de archivadas

## Auditoría

Base de integración `7f4a77ec4f71fbeb997fa8e5ddfbbf76ba38803e` (rama `develop` de fitos-web, que ya incluye el concepto de diseño aceptado; el worktree de implementación parte de ella); propose `05-routine-lifecycle` congelada en `58d57a5fdea20feeed01cc1b65e01b4d7a5cb3b2`. Casos asignados: RTN-010 (modificado), RTN-011, RTN-013, RTN-014, RTN-017, RTN-018 y RTN-019; requisitos RTN-R02 (modificado) y RTN-R03. Contratos fijados en `9835081`: `routines-api` (sha256 `a85c1340…c973`) y `session-api` (sha256 `2d395362…cbde`). El backend T01 se implementa en paralelo; este plan solo depende del contrato y los tests web usan `vi.spyOn` sobre `routines`/`sessions` y `fetch` simulado, sin código de backend.

Código de partida comprobado en el repo:

- `app/routines/api.ts`: `call()` con CSRF en métodos no GET, `RoutineError(code,status)`, `routines.{exercises,list,get,create,update}` y `routineMessage`. No hay duplicar, archivar, restaurar ni eliminar, `list()` no admite `archived` y `types.ts` no tiene el campo `archived`.
- `app/routines/RoutineDetail.tsx`: cabecera con `Editar` (enlace) y `StartRoutine`; maneja 404/401/otros con «Volver a rutinas», «Iniciar sesión» y «Volver a cargar».
- `app/routines/RoutineList.tsx`: tarjetas con `Ver rutina` y `Empezar`, sin menú de desbordamiento; estados de carga, vacío y error.
- `app/sessions/StartRoutine.tsx` y `app/sessions/api.ts`: `SessionConflictError` se crea para cualquier 409 y `StartRoutine` lo trata siempre como `draft_exists`, abriendo `DraftSheet` con `draft=null`. Con el 409 `routine_archived` (session-api) eso mostraría una hoja errónea: hay que distinguir el código.
- `app/routines/RoutineEditor.tsx`: el error de guardado pasa por `routineMessage`, que no conoce el 409.
- Rutas existentes bajo `app/app/entreno/rutinas/`: `page.tsx` (redirige a `/app/entreno?segmento=rutinas`), `nueva`, `[id]`, `[id]/editar`. La lista vive en el segmento Rutinas de `/app/entreno`. El shell marca la pestaña Entreno por `tabForPath`, de modo que una ruta nueva bajo `/app/entreno/…` la mantiene activa.
- `contracts/` y `contracts.lock` están en `b8d757e`: hay que vendorizar los dos contratos nuevos. `.dockerignore`/Dockerfile no requieren cambios.
- `app/assistant/DeleteSheet.tsx` es un diálogo modal con trampa de foco, pero su texto y su clase (`assistant-delete`) son del asistente. `routines.css` ya define `.routine-discard` (diálogo modal de rutinas) que se reutiliza.
- `tests/design-gates.test.ts` valida `docs/design/concepts/<propose>/manifest.json` con `checkConcepts`; no tiene aún la entrada de `docs/design/concepts/05/`.
- `tests/rtn.test.ts` contiene `only_editar_is_offered_on_a_routine` (RTN-010 anterior: solo Editar y ningún Duplicar/Archivar/Eliminar), que contradice el comportamiento nuevo y se actualiza en la fase `detail`. `tests/ses.test.ts` renderiza `StartRoutine`/`DraftSheet` y solo se vuelve a ejecutar.

## Decisiones locales

Acordadas con Igor (no se reabren): Duplicar, Archivar y Eliminar van en el detalle junto a Editar y Empezar; las tarjetas de la lista siguen sin menú de desbordamiento; la rutina archivada muestra solo Restaurar, Duplicar y Eliminar; archivar no pide confirmación; eliminar la pide y dice que las sesiones pasadas se conservan; al final de la lista hay un enlace «Rutinas archivadas» a una vista aparte con `GET /routines?archived=true`; duplicar abre la copia; el 409 `routine_archived` se muestra sin cambiar nada.

Locales de este plan (derivadas, ver suposiciones en el informe):

1. Ruta de la vista de archivadas: `/app/entreno/rutinas/archivadas`, página estática junto a `nueva` (tiene prioridad sobre `[id]`). Encabezado `Rutinas archivadas` y enlace «Volver a rutinas» a `/app/entreno?segmento=rutinas`.
2. El estado archivado viene de `archived` en `GET /routines/{id}`; si falta se trata como activa. Tras archivar o restaurar el detalle sigue en la misma ruta y cambia sus acciones fusionando solo `archived` de la respuesta en la rutina ya cargada (los nombres de los ejercicios no se pierden; `archiving_and_restoring_switch_the_detail_state` lo comprueba); un `role="status"` anuncia «Rutina archivada» o «Rutina restaurada». Tras eliminar (204) se navega con `router.push('/app/entreno?segmento=rutinas')`. Tras duplicar (201) se navega a `/app/entreno/rutinas/<id de la copia>?duplicada=1` (decisión 9); si la respuesta no trae `id` se muestra el error genérico.
3. Restaurar se ofrece en el detalle (no en las tarjetas de la vista de archivadas, que solo llevan `Ver rutina`, para respetar «sin menú en las tarjetas»). La rutina restaurada desaparece de la vista de archivadas al volver a ella y aparece en la lista.
4. Un `409 routine_archived` (Empezar desde un detalle o tarjeta desfasados, o Guardar en el editor) muestra «Esta rutina está archivada. Restáurala para editarla o empezarla.» en un `role="alert"` y no cambia ni navega ni abre la hoja de sesión en curso. El editor, si carga una rutina con `archived: true`, muestra ese mismo mensaje con enlace al detalle en vez del formulario.
5. Un 401 tras una acción reutiliza el manejo existente de sesión caducada: el mensaje «Tu sesión ha caducado» de `routineMessage`/`sessionMessage` mostrado en el aviso de la decisión 13, sin enlace ni pantalla nuevos y sin cambiar nada. Un 404 durante una acción muestra «Rutina no encontrada» como aviso en línea (decisión 13), sin sustituir el detalle y sin enlace; otros errores muestran el mensaje genérico de `routineMessage` y dejan el estado intacto (el concepto dibuja ese aviso con «Reintentar» y «Cerrar»). Una sola acción a la vez (`busy` + ref anti doble envío, como `StartRoutine`); mientras una acción está en vuelo `RoutineDetail` pasa `disabled` a `StartRoutine` (nueva prop opcional). En sentido inverso no se coordina: si se pulsa Archivar, Duplicar o Eliminar mientras `start` está en vuelo, el resultado se gestiona con los avisos de la decisión 13 (409 o 404); se acepta. Al cambiar `id` (p. ej. al abrir la copia) se reinician `busy`, el aviso de error y el estado anunciado; solo hay un aviso visible a la vez (el último: error, «Rutina archivada/restaurada» o el de copia). El aviso de error es el de la decisión 13, no uno preexistente.
6. El enlace «Rutinas archivadas» se muestra también con la lista vacía (puede haber archivadas) y no en los estados de carga y error.

7. **RTN-010 y RTN-019 son solo manuales**, como en la propose: su único cierre es la verificación manual de entrega (1280, 768 y 390 px, claro y oscuro). El helper exige una parte de verificación automatizada de la tarea por caso asignado, así que `verification_parts` los incluye como aporte mínimo, sin tests estructurales ni de anchos propios: RTN-010 enlaza `the_detail_offers_the_actions_of_the_routine_state` (test que crea esta tarea y que también cierra RTN-017) y RTN-019 enlaza `the_routine_lifecycle_screens_have_an_accepted_concept` (test estático que crea esta tarea). Ninguno acredita el caso; el segundo valida solo el HTML y el manifiesto ya commiteados del concepto, no las pantallas implementadas.
8. **Copia del diálogo de eliminar y avisos: manda el concepto aceptado.** Diálogo `role="alertdialog"` (sobre el `<dialog>` modal) con título «¿Eliminar «<nombre>»?», descripción «La rutina se eliminará definitivamente y no podrás recuperarla. Las sesiones pasadas hechas con ella se conservan en tu historial.» y botones `Cancelar` y `Eliminar rutina`. El test de RTN-017 comprueba ese texto.
9. **Aviso de copia:** tras duplicar se navega a `/app/entreno/rutinas/<id>?duplicada=1`. El aviso «Rutina duplicada. Ahora estás viendo «<nombre>».» lo decide la página servidor `app/app/entreno/rutinas/[id]/page.tsx`, que lee `searchParams` (patrón de `entreno/page.tsx`) y pasa una prop `duplicated` a `RoutineDetail`; no se usa `useSearchParams`, de modo que los mocks de `next/navigation` de los tests actuales (solo `useRouter`) siguen valiendo. La página entra en las rutas de `detail`.
10. **Empezar con 409 `routine_archived` y borrador previo:** si el usuario eligió «Descartar y empezar» y `start` responde 409 `routine_archived`, el borrador ya está descartado; la hoja `DraftSheet` se cierra y el mensaje de la decisión 4 se muestra en el `role="alert"` de `StartRoutine`. Sin borrador previo, el mismo mensaje sin abrir la hoja.
11. **Desviaciones respecto al concepto (declaradas aquí; el manifiesto y DESIGN.md quedan fuera del plan):** el contrato no da fecha de archivado, «Creada por ti», duración ni «Última vez» en el detalle (`GET /routines/{id}` solo añade `archived`), y no se renderizan; las tarjetas de archivadas usan recuento de ejercicios y «Última sesión» (o «Sin realizar») con la insignia «Archivada»; las fechas mantienen el formato numérico `es-ES` de la lista actual; el estado vacío de la lista conserva «Crea tu primera rutina» (fijado por `routine-list.test.tsx`); las filas de ejercicio del detalle conservan «N series · M repeticiones» con `h2` por ejercicio (el concepto dibuja «4 × 6–8»; el contrato solo tiene `target_reps` y `routine-list.test.tsx` fija el formato actual); el enlace de vuelta apunta a `/app/entreno?segmento=rutinas` y no a `/app/entreno`; se conservan los textos de carga y de error de carga existentes («Cargando rutina…», «Cargando tus rutinas guardadas…», «No se han podido cargar tus rutinas», también en archivadas) y el cuerpo genérico de `routineMessage` en los avisos de acción, en lugar de los del concepto; las tarjetas de la lista conservan `Empezar` (decisión acordada y SES-001) aunque el concepto solo dibuja `Ver rutina`.
12. **Enlace de vuelta:** se llama «← Rutinas» en el detalle y en la vista de archivadas y lo añade la fase `detail` (y `archived-view` en su vista); `layout` solo lo estiliza. El enlace «Volver a rutinas» del error de carga 404 del detalle sigue como está. Los nombres accesibles se fijan en `detail` y `archived-view`; `layout` puede actualizar `rtn-lifecycle.test.tsx` si ajusta alguno.
13. **Avisos de error de una acción** (archivar, restaurar, duplicar, eliminar): `role="alert"` con el título «No se ha podido <archivar|restaurar|duplicar|eliminar> la rutina» y el texto de `routineMessage`, más `Cerrar`. Los fallos de red y otros inesperados añaden `Reintentar`, que repite la acción. 401: solo «Tu sesión ha caducado» (decisión de Igor, sin enlace); 404: «Rutina no encontrada», sin enlace en el aviso; 409 `routine_archived`: el mensaje de la decisión 4. El estado de la rutina no cambia en ningún caso. El test de RTN-013 cubre 409, 401, 404 y red.
14. **`?duplicada=1`** queda en la URL: el aviso reaparece al recargar o al volver a la pestaña Entreno (`tab-memory` recuerda la URL con su query). Se acepta como comportamiento y no se limpia con `router.replace`; riesgo menor.
15. **Copia del concepto:** salvo los datos de la decisión 11, se renderiza el texto del concepto: la nota «Archivar no pide confirmación…» bajo las acciones, el texto de solo lectura de la rutina archivada, el subtítulo «Solo lectura. Restaura una rutina para volver a editarla o empezarla.» de la vista de archivadas y el orden de acciones del concepto (Empezar, Editar, Duplicar, Archivar, Eliminar), el mismo de la fase `detail`.
16. **Vista de archivadas y 401:** al cargar la lista de archivadas se reutiliza tal cual el manejo de `RoutineList` (texto «Tu sesión ha caducado» y enlace «Iniciar sesión» a `/login`); la decisión de «sin enlace» de Igor es solo para una acción en el detalle. No hay estado «no encontrado» en esa vista (el contrato solo falla con 401).


## Dependencia de diseño

El concepto está **aceptado el 2026-12-10** y commiteado en fitos-web `develop` (`7f4a77e`): `docs/design/concepts/05/concept-01.html` y `manifest.json`, un único concepto con `screen` `rutinas-ciclo-de-vida`, viewports 390 y 1280 px, temas claro y oscuro y los estados `empty`, `loading`, `error` y `saved`. Dibuja dos pantallas (detalle de rutina y Rutinas archivadas) más el diálogo de eliminar; el tramo final de la lista con el enlace «Rutinas archivadas» sigue los patrones del shell. Está registrado en `fitos-docs/DESIGN.md` `generatedConcepts` (`46621ed`), fuera de este plan. La base del plan incluye ese commit, así que no hay secuencia de bloqueo: la fase `layout` puede implementarse tras `detail` y `archived-view`, y conviene que estas dos ya sigan el marcado del concepto. 768 px no es viewport del manifiesto (`checkConcepts` exige 390 y 1280) y se comprueba en la verificación manual.

## Impacto y regresión

Sin migraciones ni escritura de datos persistidos en el cliente: no se guarda nada en `localStorage`, cookies ni IndexedDB (`changes_data: false` en todas las fases); la persistencia es la API. Regresión: tests existentes `rtn`, `ses`, `ai-actions`, `routine-list`, `routine-editor`, `routine-a11y`, `session-logger`, `session-conflict`, `draft-start`, `session-api`, `routines-api`, `shell`, `design-gates`; casos RTN-004, RTN-005, RTN-009 y SES-001 a SES-003. Cuidado con `routine-list.test.tsx`, que cuenta encabezados `h3` y el detalle `h2`: el enlace nuevo no es encabezado y el diálogo (con `h2`) solo existe abierto.

## Phase client

Objetivo: cliente tipado y contratos vendorizados.

- Copiar `routines-api.md` y `session-api.md` de `fitos-docs/contracts` en la revisión `9835081` a `contracts/`, y actualizar `contracts.lock` con revisión y sha256 de ambos.
- `types.ts`: `Routine` gana `archived?: boolean`.
- `api.ts`: `list(archived=false)` pide `routines` o `routines?archived=true`; `duplicate(id)`, `archive(id)`, `restore(id)` (POST `routines/{id}/<acción>`, devuelven `Routine` con `unwrap`) y `remove(id)` (DELETE, 204). `call` ya añade CSRF a métodos no GET y admite cuerpos vacíos y 204. `routineMessage` añade el 409 `routine_archived` (mensaje de la decisión 4); `sessionMessage` también.
- Como `routineMessage`, `sessionMessage` y `list` tienen más consumidores, la fase ejecuta también `routine-editor`, `routine-a11y`, `session-logger`, `session-conflict`, `routine-list`, `draft-start` y `ses`.
- Tests: `routine_lifecycle_calls_use_the_contract_routes_with_csrf` (rutas, métodos, CSRF y, sin cuerpo, `?archived=true`, escape del id) y `the_routines_contract_is_vendored_at_the_proposal_revision` (lock y sha256 de los dos ficheros), en `tests/routines-api.test.ts`; `tests/session-api.test.ts` se amplía con el 409 `routine_archived` que no se confunde con `draft_exists`.

## Phase detail

Objetivo: acciones en el detalle (RTN-010, RTN-017, RTN-011, RTN-014, RTN-013).

- `RoutineDetail.tsx`: activa → `Empezar`, `Editar` (enlace), `Duplicar`, `Archivar`, `Eliminar` (orden del concepto aceptado; Editar es un enlace y el resto botones, y el test las busca por rol y nombre sin fijar el orden); archivada → `Restaurar`, `Duplicar`, `Eliminar` sin Editar ni Empezar. Barra de acciones `.routine-actions` con `flex-wrap`. Estado `busy`, mensaje de error y `role="status"` según las decisiones 2, 4 y 5.
- `RoutineDeleteDialog.tsx`: `<dialog>` modal reutilizando `.routine-discard`, con el patrón de foco de `DeleteSheet` (foco inicial en Cancelar, Tab atrapado, Escape cierra salvo ocupado, foco vuelve al disparador). Texto de la decisión 8. Cancelar o Escape no llaman a la API.
- `StartRoutine.tsx`: ante `SessionConflictError` con código `routine_archived` muestra el mensaje y no abre `DraftSheet`; con borrador previo se aplica la decisión 10. El 401 de Empezar ya usa `sessionMessage` («Tu sesión ha caducado»), sin cambios (decisión 5).
- `tests/rtn.test.ts`: `only_editar_is_offered_on_a_routine` se renombra a `the_detail_offers_editar_empezar_and_the_lifecycle_actions` y exige ahora Editar, Empezar y Duplicar, Archivar y Eliminar; se vuelve a ejecutar `tests/ses.test.ts`.
- `app/app/entreno/rutinas/[id]/page.tsx`: lee `searchParams.duplicada` (decisión 9). `RoutineDetail` añade el enlace «← Rutinas» (decisión 12) y los avisos de la decisión 13.
- `RoutineEditor.tsx`: mensaje del 409 y bloqueo si la rutina cargada está archivada (decisión 4).
- Tests en `tests/rtn-lifecycle.test.tsx` (con `vi.mock('next/navigation')` y `vi.spyOn` del cliente):
  - `the_detail_offers_the_actions_of_the_routine_state` (RTN-017 y RTN-010): detalle activo y archivado con sus botones exactos y ausencia de Editar/Empezar en el archivado; archivar llama a la API sin diálogo; Eliminar abre el diálogo con el texto de sesiones conservadas y no llama a `remove` hasta confirmar; Cancelar no la llama.
  - `archiving_and_restoring_switch_the_detail_state`: tras archivar y restaurar cambian las acciones y el estado anunciado.
  - `duplicating_calls_the_api_and_opens_the_copy` (RTN-011): `duplicate` con el id, `router.push` a la ruta de la copia con `?duplicada=1` y aviso en el detalle (decisión 9); error y doble clic.
  - `deleting_calls_the_api_and_returns_to_the_list` (RTN-014): `remove` tras confirmar y `push` a la lista; 404 muestra «Rutina no encontrada»; fallo mantiene el detalle.
  - `the_detail_page_reads_the_duplicated_notice_from_the_url`: la página `[id]/page.tsx` recibe `searchParams` con `duplicada=1` y `RoutineDetail` muestra el aviso; sin el parámetro, no.
  - `an_archived_routine_error_is_shown_without_changes` (RTN-013): `fetch` simulado devuelve 409 `routine_archived` en `PUT` (editor) y en `POST /sessions/draft` (Empezar): se muestra el mensaje, no hay `push`, no se abre la hoja de sesión en curso y no se reintenta; el editor con `archived: true` no muestra el formulario; Empezar con borrador previo, «Descartar y empezar» y 409 cierra la hoja y muestra el mensaje (decisión 10); 401, 404 y fallo de red en acciones muestran los avisos de la decisión 13 sin cambiar el estado.

## Phase archived-view

Objetivo: enlace y vista aparte (RTN-018).

- `RoutineList.tsx`: enlace `Rutinas archivadas` a `/app/entreno/rutinas/archivadas` tras la lista (decisión 6). Las tarjetas no cambian: `Ver rutina` y `Empezar`, sin menú.
- `ArchivedRoutines.tsx` y `app/app/entreno/rutinas/archivadas/page.tsx`: carga `routines.list(true)`; tarjetas con nombre, recuento y última sesión y `Ver rutina`, sin `Empezar`; estados de carga, vacío («No tienes rutinas archivadas»), error con «Volver a cargar» y sesión caducada.
- Tests: `archived_routines_have_their_own_view` (lista solo activas con el enlace al final, también con la lista vacía y no en los estados de carga y error (decisión 6); el enlace apunta a la vista; la vista pide `archived=true` y solo muestra archivadas; tras restaurar desde el detalle la vista ya no la lista y la lista sí); las tarjetas de lista y de archivadas no tienen botones Duplicar, Archivar, Eliminar ni de menú (`aria-haspopup`)); `the_archived_view_handles_empty_loading_error_and_expired_states`.

## Phase layout

Objetivo: fidelidad visual al concepto aceptado y entrada del concepto en las puertas estáticas de diseño. Esa puerta valida el HTML y el manifiesto ya commiteados (pasaría en la base), no las pantallas implementadas; la fidelidad real se comprueba en la verificación manual de RTN-010 y RTN-019.

- La fase reejecuta `rtn`, `routine-list` y `routine-a11y` tras los cambios de marcado y estilo.
- Ajustar `routines.css`, el detalle, el diálogo y la vista al concepto: acciones con envoltura y objetivos táctiles de 44 px, nada recortado, diálogo contenido en el viewport, solo tokens (sin hexadecimales), insignia «Archivada», enlace «← Rutinas», avisos en línea. Sin los datos de la decisión 11.
- `design-gates.test.ts`: test `the_routine_lifecycle_screens_have_an_accepted_concept` con `checkConcepts('docs/design/concepts/05/', ['rutinas-ciclo-de-vida'])`, que valida el manifiesto existente (id `concept-01`, 390 y 1280, claro y oscuro, estados, copy `es`, `tokens.css`/`scale.css`, sin hex, navegación lateral e inferior).

## Riesgos abiertos

- Decisión 10 (no acordada con Igor): con un borrador en curso y una vista desfasada de una rutina ya archivada, «Descartar y empezar» elimina el borrador antes de que `start` responda 409 y el miembro no empieza ninguna sesión; el descarte lo confirma el propio miembro y la hoja se cierra.
- Desviaciones del concepto de la decisión 11.
- `Reintentar` repite la acción tras un fallo de red: `POST /duplicate` no es idempotente (una respuesta perdida ya aplicada crearía una segunda copia) y un `DELETE` repetido responde 404 («Rutina no encontrada»); se acepta.

## Verificación de casos

- RTN-010 y RTN-019: solo manuales (decisión 7); su parte automatizada es un aporte mínimo que no los cierra. Se comprueban en la entrega con un miembro con rutinas activas y archivadas, en 1280, 768 y 390 px, en claro y oscuro.
- RTN-011: `duplicating_calls_the_api_and_opens_the_copy` (contrato `routines-api`; el lado backend lo cubre su propia tarea).
- RTN-013: `an_archived_routine_error_is_shown_without_changes`.
- RTN-014: `deleting_calls_the_api_and_returns_to_the_list`.
- RTN-017: `the_detail_offers_the_actions_of_the_routine_state`.
- RTN-018: `archived_routines_have_their_own_view`.
