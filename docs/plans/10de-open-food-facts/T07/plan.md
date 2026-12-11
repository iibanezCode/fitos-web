# T07 fitos-web: atribución en Ajustes, regla del editor de recetas y revisión responsive

## Auditoría

Base: develop de `fitos-web` con T03, T05 y T06 integrados. Backend T01, T02 y T04 integrados: las copias llevan `source: off`, `brand` y `barcode`, y `POST/PATCH /nutrition/recipes` responde `422 invalid_ingredients` para ellas (contrato `nutrition-api`, `food-search-api`).

Alcance congelado: OFF-031 (parte web), OFF-037 y OFF-039; requisitos OFF-R07, OFF-R08 (solo la parte de anchos y temas) y OFF-R09; decisiones D12, D13, D17, D18. Fuera de alcance: conceptos de diseño (T09), HTTPS (T08), backend, `DESIGN.md`.

Código de partida: `RecipeEditor.tsx` ya filtra con `eligibleFood` (solo `source==='manual'`), de modo que una copia OFF nunca se ofrece, pero no explica por qué; `DataPrivacy.tsx` tiene cuatro filas «Todavía no disponible» y `tests/privacy.test.tsx` (módulo ACC, integrado) fija exactamente 4 textos, 4 filas sin enlaces y un único enlace en la pantalla (el de volver); `FoodAttribution.tsx` ya exporta `OFF_ATTRIBUTION`, `offUrl` y el componente de T05.

## Decisiones locales

1. **Editor de recetas.** Las copias OFF no se ofrecen (ya ocurre). Cuando la lista de alimentos del miembro contiene al menos uno con `source: off`, el paso Ingredientes muestra, junto al buscador, la nota «Los alimentos de Open Food Facts no se pueden usar en recetas; crea un alimento manual con sus valores» (texto fijado por OFF-031). Sin copias OFF no se muestra, para no ensuciar el caso común. Si el backend aun así responde `422 invalid_ingredients` el editor ya lo trata (paso Ingredientes y «Revisa los campos marcados»); no se cambia.
2. **Ajustes.** Una tarjeta propia bajo las cuatro filas (no es una fila «Todavía no disponible» ni fila `aria-disabled`): «Datos de Open Food Facts (ODbL)» con dos enlaces externos, «Open Food Facts» (`https://world.openfoodfacts.org`, la fuente) y «Licencia ODbL» (`https://opendatacommons.org/licenses/odbl/1-0/`), `target="_blank"` y `rel="noreferrer"`. Se reutiliza `OFF_ATTRIBUTION` de `FoodAttribution.tsx`. Las URL y el texto de los enlaces son redacción local (el caso fija el texto de atribución y que haya enlace a la fuente y a la licencia).
3. **`tests/privacy.test.tsx`.** Solo se toca lo imprescindible: el recuento de enlaces de la pantalla pasa de 1 a 3 (volver + los dos de la atribución) y el enlace de volver se identifica por su rol y nombre en vez de ser el único. Las comprobaciones de las 4 filas (texto, `aria-disabled`, sin enlaces ni controles dentro) siguen intactas.
4. **Responsive (OFF-037).** El caso es manual (390, 768 y 1280 px, claro y oscuro, zoom 200 %). Entregamos, antes de ello, endurecimiento por CSS: `overflow-wrap:anywhere` en resultados, detalle y atribución; objetivo mínimo de 44 px en los enlaces de la atribución; `max-height`/scroll en `.nutrition-dialog` (hoja de escaneo con zoom 200 %); `.nutrition-tabs` sin desborde. La parte automatizada es una auditoría de la hoja `nutrition.css` y `account.css` (test local `the_search_screens_work_at_every_width_and_theme`): reglas presentes y ausencia de anchos fijos en píxeles que no sean `max-width`. La revisión visual real queda para deliver. Todos los colores van con los tokens existentes, así que claro/oscuro no cambia.
5. **D16/D18.** `fetch` y servicios simulados; los tres tests están en `tests/off.test.tsx` con el nombre exacto de `propose.yaml` para OFF-031 y OFF-039 y el nombre local del título para OFF-037 (su punto en propose es manual y sin tests).

## Regresión

`tests/privacy.test.tsx`, `tests/rec-recipes.test.tsx`, `tests/nut-foods.test.tsx` y el resto de `tests/off.test.tsx`; suite completa, `npx tsc --noEmit` y `npx next build` al final. No hay datos persistidos (`changes_data: false`).

## Phase recipes

Archivos: `RecipeEditor.tsx`, `nutrition.css` (estilo de la nota), `tests/off.test.tsx`. Caso OFF-031. Test `a_copy_cannot_be_a_recipe_ingredient`: con una copia OFF y un alimento manual, el editor lista solo el manual, muestra la nota exacta, y al guardar la receta con el manual se llama a `createRecipe` con el `food_id` manual; además, si `createRecipe` rechaza con 422 `invalid_ingredients` se queda en Ingredientes con el aviso de revisión. Independiente de las otras fases.

## Phase attribution

Archivos: `DataPrivacy.tsx`, `account.css` (esta fase es dueña de la regla de 44 px de los enlaces de la atribución en Ajustes), `tests/privacy.test.tsx`, `tests/off.test.tsx`. Caso OFF-039. Test `ajustes_shows_the_attribution`: renderiza `DataPrivacy` y comprueba el texto, el enlace a la fuente, el de la licencia y que no están dentro de ninguna fila «Todavía no disponible». Independiente.

## Phase responsive

Archivos: `nutrition.css`, `account.css` (solo ajustes de verificación si la auditoría lo exige), `tests/off.test.tsx`. Depende de `recipes` y `attribution` porque la auditoría lee sus hojas (estilo de la nota y enlaces de Ajustes). Caso OFF-037. Test `the_search_screens_work_at_every_width_and_theme`: lee las hojas de estilo y comprueba las reglas citadas en la decisión 4. Orden: recipes y attribution primero, responsive al final.
