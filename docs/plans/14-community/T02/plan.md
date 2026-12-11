# T02 fitos-web: botón Comunidad, campana y página de notificaciones

## Auditoría

Backend de Comunidad T01 a T04 integrado en develop; las notificaciones cuelgan de `/api/notifications` (contrato congelado y `app/community/notifications_router.py` del backend, prefijo `/api/notifications`), no de `/api/community/notifications` como decía el enunciado de la tarea. La web usa `/api/notifications`, `/api/notifications/unread-count` y `/api/notifications/read`; solo `POST /notifications/read` necesita `X-CSRF-Token`; los GET no.

Alcance: NAV-018, NAV-019, NAV-020 (manual, con una parte automática suplementaria), COM-057, COM-058 y COM-053 (lado consumidor); requisitos NAV-R01 (modificado) y COM-R08; decisiones D10, D13, D16, D30. Contrato `community-api` en la revisión `b7232ea4ce8cbaa01fe524c0de6c1bfadca58f94` (SHA-256 `f5af0f9429e409bc318c94137a99de3ec066818693aa276ed223e81909df5765`). Fuera de alcance: pantalla `/app/comunidad` (T03), bloqueos, reportes y perfil público (T04), edición de `DESIGN.md` y aceptación del concepto.

Código de partida: `TopBar.tsx` pinta título, `Asistente` y el perfil; `shell.css` oculta título y perfil desde 768 px y fija controles de 44 px; `destinations.ts#titleForPath` conoce Ajustes y Asistente; `Shell.tsx` compone sidebar, rail, top bar y bottom bar; los tests de shell montan `<Shell>` sin `fetch`, así que el sondeo debe ignorar errores. `app/assistant/api.ts` es el patrón de cliente (CSRF, error con código, validadores).

## Decisiones locales

1. La campana muestra el recuento numérico (nada, «3», «99+») según COM-057; el concepto 03 dibuja un punto sin número. Gana el caso congelado; es una divergencia del concepto pendiente de aceptación, no se edita `DESIGN.md`.
2. El botón de la página es «Marcar todo como leído» (COM-058) y no «Marcar todas como leídas» del concepto.
3. `Bell` y `useUnreadCount` funcionan sin proveedor (valor de contexto por defecto, recuento nulo y sin `fetch` desde `TopBar`); `tests/ai-assistant.test.tsx` fija el `TopBar` actual y debe seguir pasando: se conserva literal la línea CSS `.top-bar > span, .top-bar .profile-entry, .focused-top-bar { display: none; }` y `.assistant-entry` nunca recibe `display: none`; las etiquetas bajo 480 px se ocultan con una clase visualmente oculta (clip), no con `display: none`.
3a. API de `UnreadCount.tsx` (fase bell): el contexto expone `{count: number|null, sync(count:number)}`; sin proveedor `count` es `null` y `sync` no hace nada. La fase page solo consume `sync` y no modifica `UnreadCount.tsx`. El proveedor ignora los errores de `fetch` y limpia el intervalo y el listener de foco al desmontar (los tests de `Shell` sin `fetch`, incluido `focused-flow`, deben seguir pasando).
3b. Una sola barra superior responsiva: Asistente, Comunidad, campana y perfil. Por debajo de 480 px las etiquetas de Asistente y Comunidad se ocultan visualmente y el icono conserva el nombre accesible (NAV-020); todos los controles miden 44 px. Desde 768 px siguen ocultos el título y el perfil como hoy.
4. No se añade Comunidad a sidebar, rail ni bottom bar (NAV-R01). `titleForPath` devuelve «Comunidad» para `/app/comunidad` y «Notificaciones» para `/app/notificaciones`. La ruta `/app/comunidad` la crea T03; hasta entonces el enlace apunta a una ruta aún inexistente.
5. Contador: `UnreadCountProvider` (dentro de `Shell`) lee `GET /notifications/unread-count` al montar, al recuperar el foco de la ventana y cada 60 s (D30); un fallo conserva el último valor sin mostrar error. La página sincroniza el contador con el `unread_count` de cada respuesta de lista y de `POST /notifications/read`.
6. Página: agrupa por `group` (`social` se titula «Social»; un grupo desconocido usa su identificador con inicial mayúscula), orden recibido (más recientes primero), estados cargando, error con «Reintentar», vacío «No tienes notificaciones», «Cargar más» con `next_cursor` opaco. Textos: «@handle te ha enviado una solicitud de amistad.» y «@handle ha aceptado tu solicitud de amistad.»; un tipo desconocido muestra «Tienes una notificación nueva.». Fecha `dd/mm/aaaa · hh:mm` en la zona del perfil si existe.
7. Marcar como leído solo se ofrece como «todo» (`{all:true}`, todo o nada); abrir la página no marca nada y no se marca por id porque ningún caso lo pide. Si el POST falla se muestra «No se ha podido marcar como leída» con «Reintentar» y nada cambia.
8. Los tests usan `fetch` simulado; un caso = un test sin parametrizar con los nombres de los puntos (D13): `tests/nav.test.ts` (`.ts`: `createElement`, con `vi.mock('next/navigation')` de `pathname` variable por test y el mock de `ProfileProvider` ampliado con `clear`) para NAV y `tests/com.test.tsx` para COM.

## Impacto y regresión

Se añaden el contrato vendorizado, `app/community/*`, la ruta `app/app/notificaciones/page.tsx`; se modifican `TopBar.tsx`, `Shell.tsx`, `destinations.ts`, `shell.css` y `contracts.lock` (solo la entrada nueva). Regresión: suite completa con atención a `tests/ai-assistant.test.tsx`, `tests/shell.test.tsx`, `tests/focused-flow.test.tsx`, `tests/session-detail.test.tsx`, `tests/session-logger.test.tsx`, `tests/session.test.tsx` y `tests/tab-memory.test.ts` (montan `Shell` y ejecutarán el sondeo), `tests/hoy.test.tsx` y `tests/ai-assistant.test.tsx`; `tsc` y `next build`.

## Datos persistidos

Ninguna fase escribe almacenamiento local, cookies ni migraciones. Todas declaran `changes_data: false`.

## Phase client

Vendorizar `contracts/community-api.md` y registrar revisión y SHA-256 en `contracts.lock`. Crear `app/community/notifications.ts` con `Notification`, `NotificationsPage`, `NotificationsError` (código y estado), validadores estrictos (id, type, group, created_at ISO, read booleano, payload objeto; `unread_count` entero no negativo; `next_cursor` string o null) y `notifications.list(cursor?)`, `unreadCount()` y `markAllRead()` con CSRF en el POST, credenciales y `no-store`. `a_request_notifies_the_recipient` (COM-053, punto de contrato, lado consumidor) comprueba que el lock contiene la revisión, que una notificación `friend_request_received` con `payload {request_id, handle:'ana'}` sin leer es aceptada por el cliente y que una forma inválida se rechaza; el render en la página se cubre en la fase page con el mismo nombre de test ampliado.

## Phase bell

Crear `UnreadCount.tsx` (contexto, sondeo y `useUnreadCount`) y `Bell.tsx` (enlace a `/app/notificaciones`, icono Bell, insignia numérica con tope «99+» aria-hidden, nombre accesible «Notificaciones» o «Notificaciones, N sin leer», sin insignias por tipo). Reescribir `TopBar` con Asistente, Comunidad (icono Users, enlace a `/app/comunidad`, `aria-current` en esa ruta), campana y perfil; montar el proveedor en `Shell`; ampliar `titleForPath`; CSS de etiquetas ocultas bajo 480 px y de la insignia con tokens. Tests: `the_top_bar_opens_comunidad_and_the_bell` (NAV-018) monta `Shell` en `/app/comunidad`, comprueba un único enlace Comunidad inmediatamente después de Asistente, la campana con su recuento y href, el título, que sidebar, rail y bottom bar no contienen Comunidad y que las cuatro pestañas no cambian; `hoy_carries_no_social_card` (NAV-019) monta `Hoy` con `fetch` que devolvería amigos y una solicitud y comprueba que no hay tarjeta ni enlace a `/app/comunidad`; `the_top_bar_fits_at_every_width` (comprobación técnica de NAV-020; el caso sigue manual y queda para la entrega; el helper exige una parte de tarea con enlace automático, que es solo la contribución técnica) comprueba nombres accesibles y reglas de 44 px y de ocultar etiquetas; `the_bell_shows_one_unread_count` (COM-057) comprueba 0, 3 y 120 con `fetch` simulado.

## Phase page

Crear `app/app/notificaciones/page.tsx` y `NotificationsPage.tsx` con los estados y textos de la decisión 6 y el botón «Marcar todo como leído», y `community.css` con tokens y controles de 44 px. `the_notifications_page_groups_by_type` (COM-058) con 2 solicitudes sin leer y 1 aceptación leída comprueba el grupo «Social», el orden, las marcas «Sin leer», que tras pulsar el botón la campana no muestra insignia y que sin notificaciones aparece «No tienes notificaciones». `a_request_notifies_the_recipient` se amplía para comprobar que la página muestra «@ana te ha enviado una solicitud de amistad.» como sin leer.
