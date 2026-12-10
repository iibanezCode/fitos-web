# T03 fitos-web: segmento Entreno de Progreso, récords al terminar y peso en Hoy

## Auditoría

Base: `develop` de fitos-web con T01 (segmentos, Cuerpo, `LineChart`, `bodyApi`) y T02 (`progress.training/target/setTarget`, `TargetReadout`, `WeekSummary`, insignia de racha) integrados. Alcance congelado: TRP-014 (punto web), TRP-018, TRP-019, TRP-020, HIS-012, NAV-014, NAV-015 y NAV-016 (concepto del segmento Entreno); requisitos TRP-R03, TRP-R04, TRP-R05, NAV-R03, NAV-R04; decisiones D02 a D04, D06, D08, D12 a D15. Fuera de alcance: segmento Cuerpo, sparkline de peso (D04), selector de rango y cardio (D06), Nutrición.

Código de partida:
- `app/app/progreso/page.tsx` pinta `<Body/>` o `<WeekProgress/>` según `?segmento=`. `WeekProgress` (cifras de la semana vía `progress.week()`) es el contenido actual del segmento Entreno.
- `app/progress/api.ts` tiene `week`, `today`, `training`, `target`, `setTarget` con validadores estrictos y `ProgressError`; no hay clientes de récords, progresión ni volumen. `get()` no se exporta; se añaden métodos al mismo objeto `progress`.
- `LineChart` (SVG propio, clases globales `body-chart-*` de `body.css`) acepta puntos `{date,value}`; no hay gráfica de barras.
- `SessionLogger.tsx` muestra el resumen de fin con duración, series y volumen; `FinishResult.summary` no incluye `new_records`.
- `Hoy.tsx` pinta el tile Progreso con el texto fijo «Sin mediciones» y ya hace `Promise.allSettled` de `week`, `today` y `training`.
- `contracts/session-api.md` está vendorizado en `9835081` (sha `2d39…`); el propose congela `session-api` en `e9a8205` (sha `4e6d…`), que añade `new_records`. `tests/routines-api.test.ts` fija el sha antiguo.

Contrato congelado: `progress-api` secciones «Records and charts» (`GET /progress/records`, `/progress/exercises`, `/progress/exercises/{id}`, `/progress/volume`) y «Body measurements» (`GET /progress/body`: `latest`, `delta_14d_kg`); `session-api`: `summary.new_records = [{exercise_id,name,weight_kg,reps}]`. Los endpoints de backend T03 llegan en otra tarea: los tests usan mocks del contrato, como T01 y T02.

## Decisiones locales

1. **Gráficas.** Se reutiliza `LineChart` para la progresión (peso máximo por sesión, convertido a la unidad del miembro). Para el volumen semanal se añade `BarChart`, SVG propio sin dependencias, mismo estilo y tokens. Cada gráfica lleva un párrafo de resumen enlazado con `aria-describedby` y una tabla en `<details>` «Ver datos» (`DataTable.tsx`; `Body.tsx` no se toca, T01 está integrada).
2. **Composición del segmento.** La página monta `WeekProgress` (con objetivo de solo lectura), `Records`, `ExerciseProgression` y `WeeklyVolume`. Cada bloque carga y falla por separado, con su estado de carga, error y reintento; un fallo no oculta a los demás.
3. **Objetivo de solo lectura (HIS-012).** `WeekProgress` pide además `progress.target()` y pinta `TargetReadout`. Si el objetivo falla se omite sin alerta (las cifras de la semana siguen sin objetivo); no hay botón de edición, que vive en Entreno (T02).
4. **Récords.** Lista por ejercicio «Nombre, peso × repeticiones, fecha», mejor sesión (rutina, volumen, fecha) y racha más larga en semanas (`longest_streak_weeks`). Vacío: «Aún no hay récords». Sin insignias ni 1RM (D13). La racha actual no se duplica aquí.
5. **Progresión.** Selector nativo `<select>` «Ejercicio» alimentado por `GET /progress/exercises`, con el primer ejercicio (orden por nombre) seleccionado al cargar. Cambiar de ejercicio pide `GET /progress/exercises/{id}` con guardia de generación. Resumen: número de sesiones, rango de fechas, mejor serie. Sin ejercicios: explicación y ninguna gráfica.
6. **Datos insuficientes (TRP-019).** Progresión con menos de dos puntos, o volumen con sesiones en menos de dos semanas de las 12, sustituye la gráfica por «Aún no hay datos suficientes para dibujar esta gráfica…» (con la causa). El resumen de texto y la tabla siguen disponibles.
7. **Unidades.** Pesos y volúmenes con `formatWeight`/`formatVolume` según `useUnits()`; el eje de la progresión usa la unidad convertida. En el resumen de fin de sesión se muestra en kg, igual que el volumen ya presente allí.
8. **Fin de sesión (TRP-014).** El resumen del logger añade «Récords batidos» solo cuando `new_records` no está vacío: «Sentadilla: 102,5 kg × 5 repeticiones». Un ejercicio de primera vez no aparece porque el backend no lo envía (D13). `new_records` ausente se trata como vacío.
9. **Hoy (NAV-014/015).** `Hoy` añade `bodyApi.summary()` a su `Promise.allSettled`. Tile Progreso: sin mediciones (`latest` nulo) «Sin mediciones»; con ellas, último peso, «Cambio en 14 días: ±N» si `delta_14d_kg` no es nulo o «Sin tendencia todavía» si lo es, y «Cintura» solo si `latest.waist_cm` existe. Fallo de la carga: «No disponible», silencioso para el resto de Hoy. Sin sparkline (D04). El tile sigue siendo un enlace a Progreso; el tile Entreno y la insignia de T02 no cambian.
10. **Contrato vendorizado.** `contracts/session-api.md` y `contracts.lock` pasan a `e9a8205`/`4e6d…`; `tests/routines-api.test.ts` se actualiza al nuevo sha.
11. **Concepto (D08, NAV-016).** `concept-02.html` dibuja el segmento Entreno, la hoja de objetivo y los cambios de Hoy, reutilizando el estilo de `concept-01` (shell, tokens, estados vacío/carga/error/guardado, 390 y 1280 px, claro y oscuro, copy final). Se añade al manifiesto de 08ab y `the_cuerpo_concept_meets_the_design_gates` pasa a comprobar `['cuerpo','entreno']` y la copy clave de ambos. No se edita `DESIGN.md`; la aceptación es del usuario y queda como pregunta en el informe.
12. **Estilos.** `training.css` con tokens semánticos, objetivos táctiles de 44 px, sin colores fijos ni anchos fijos; tablas apiladas en móvil como en Cuerpo.

## Impacto y regresión

Nuevos: `Records.tsx`, `ExerciseProgression.tsx`, `WeeklyVolume.tsx`, `BarChart.tsx`, `DataTable.tsx`, `training-format.ts`, `training.css`, `concept-02.html`. Modificados: `app/progress/api.ts`, `types.ts`, `WeekProgress.tsx`, `app/app/progreso/page.tsx`, `app/sessions/types.ts`, `SessionLogger.tsx`, `Hoy.tsx`, `hoy.css`, `manifest.json`, `contracts/session-api.md`, `contracts.lock` y los tests. Regresión: HIS-005 (`progress.week` sin cambios), HIS-010, NAV-012/NAV-013 (insignia y objetivo en Hoy), TRP-017 (resumen en Entreno), BDY-012 (Cuerpo no cambia) y SES-010 (resumen de fin).

## Alcance de la evidencia automatizada

TRP-018, TRP-020, HIS-012 y NAV-016 tienen puntos manuales en propose.yaml. Los tests automatizados enlazados son una guarda estructural complementaria de la contribución de la tarea; no sustituyen los puntos manuales, que siguen pendientes de resultado manual en deliver (anchos 1280, 768 y 390 px en claro y oscuro, revisión del segmento en un entorno real y aceptación del concepto por el usuario).

## Datos persistidos

Ninguna fase escribe datos persistidos: solo lectura de la API y UI. El almacenamiento local no se usa. `changes_data: false` en todas las fases.

## Phase client

Vendorizar `session-api.md` en `e9a8205`. Añadir tipos `ExerciseRecord`, `BestSession`, `Records`, `ExerciseRef`, `ExercisePoint`, `ExerciseProgress`, `VolumeWeek` y los métodos `progress.records()`, `progress.exercises()`, `progress.exercise(id)`, `progress.volume()` con validadores estrictos (fechas `YYYY-MM-DD`, números finitos no negativos, listas; `exercise_id` codificado en la URL; `404` conserva el estado). `FinishResult.summary.new_records`. Tests: `the_training_progress_clients_validate_records_exercises_and_volume` (rutas, respuestas válidas y malformadas, 404, red) en `progress-api.test.ts`; sha del contrato en `routines-api.test.ts`; `session-api.test.ts` comprueba que `finish` conserva `new_records`.

## Phase entreno-segment

Componentes `Records`, `ExerciseProgression`, `WeeklyVolume`, `BarChart`, `DataTable`, helpers de formato y CSS; `WeekProgress` con el objetivo; página de Progreso. Tests en `tests/trp.test.tsx`: `the_entreno_segment_shows_records_progression_and_volume` (TRP-018: cifras con objetivo de solo lectura, lista de récords, selector que cambia de ejercicio, barras de 12 semanas, resumen y tabla de cada gráfica), `a_chart_without_enough_data_explains_itself` (TRP-019: un punto y una sola semana con sesiones; explicación, sin SVG, tablas presentes), `entreno_in_progreso_works_at_three_widths` (TRP-020: guarda estructural sobre el CSS y el SVG: `viewBox` y ancho fluido, rejilla que colapsa bajo 768 px, tablas apiladas bajo 768 px, sin anchos fijos en px superiores a 390, objetivos de 44 px; la validación visual a 1280, 768 y 390 px queda manual en deliver) y se ajustan `tests/his.test.ts` (HIS-005, sigue sin objetivo ni racha en `progress.week`) y `tests/bdy.test.tsx` (BDY-012, que renderiza la página con `?segmento=entreno`) para mockear `progress.target` y los nuevos componentes; se amplía `progreso_shows_the_weekly_entreno_segment` (HIS-012, objetivo como contexto de solo lectura y sin botón de edición) en `progress-view.test.tsx`.

## Phase finish-records

`SessionLogger` pinta «Récords batidos» desde `new_records`. Test `finishing_reports_the_records_it_beats` en `tests/trp.test.tsx`: ejercicio batido (102,5 kg × 5) listado, el de primera vez ausente porque el mock no lo trae y sin sección cuando la lista está vacía; los mocks de finish de `ses.test.ts` y `session-conflict.test.tsx` incluyen `new_records: []`.

## Phase hoy-weight

Cambios localizados en el tile Progreso de `Hoy.tsx` y su CSS. Tests en `tests/nav.test.ts`: `hoy_shows_the_latest_weight_and_its_change` (miembro con 14 días de mediciones: último peso, cambio, cintura solo si existe; miembro con una medición: último peso y «Sin tendencia todavía»; en lb) y `hoy_without_measurements_says_so` («Sin mediciones»). `hoy.test.tsx` se adapta si el mock de `bodyApi` lo requiere.

## Phase concept

`concept-02.html` con las cuatro vistas de estado, la hoja de objetivo y el tile de Hoy; manifiesto y `design-gates.test.ts`. Los estados y copy de `concept-02` están verificados por la puerta de diseño; la aceptación del usuario es manual y queda fuera de este plan.
