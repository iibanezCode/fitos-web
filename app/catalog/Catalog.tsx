"use client";

import { Bell, Dumbbell, House, Search, Sparkles, Trash2 } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import {
  AVATAR_TONES,
  BADGE_TONES,
  BUTTON_VARIANTS,
  CALLOUT_TONES,
  CARD_VARIANTS,
  CONFIRM_TONES,
  ICON_BUTTON_VARIANTS,
  SKELETON_VARIANTS,
  STAT_SIZES,
  TIMER_STATES,
  ActionBar,
  Avatar,
  Badge,
  BarChart,
  Button,
  ButtonLink,
  Callout,
  Card,
  Checkbox,
  Chip,
  ConfirmDialog,
  DataTable,
  Dialog,
  EmptyState,
  Field,
  Figure,
  IconButton,
  IconFace,
  LineChart,
  ListRow,
  MacroLine,
  Meter,
  NumberField,
  PageHeader,
  RadioGroup,
  Ring,
  Segmented,
  Select,
  Sheet,
  Skeleton,
  Sparkline,
  Spinner,
  Stat,
  Tabs,
  Textarea,
  Timer,
  Tooltip,
} from "../ui";
import "./catalog.css";

// The component catalog of /app/design (DSN-R05): every app/ui component with its variants and
// states, once on a light panel and once on a dark one. Specimen text names the component, the
// variant and the state; the figures are the examples of the accepted mockups, never member data.

function Specimen({ name, children }: { name: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="catalog-specimen" data-component={name} aria-labelledby={id}>
      <h3 id={id}>{name}</h3>
      <div className="catalog-row">{children}</div>
    </section>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="catalog-item">
      {children}
      <span className="catalog-caption">{label}</span>
    </div>
  );
}

const VARIANT_NAMES: Record<string, string> = {
  primary: "Primario",
  secondary: "Secundario",
  tertiary: "Terciario",
  danger: "Peligro",
  raised: "Elevado",
  quiet: "Discreto",
  carved: "Tallada",
  flat: "Plana",
  hero: "Destacada",
  compact: "Compacta",
  positive: "Positivo",
  estimate: "Estimación",
  caution: "Aviso",
  neutral: "Neutro",
  error: "Error",
  count: "Contador",
  info: "Información",
  sage: "Salvia",
  terracotta: "Terracota",
  sand: "Arena",
  running: "En marcha",
  paused: "En pausa",
  idle: "Sin iniciar",
  page: "Página",
  card: "Tarjeta",
  list: "Lista",
  lines: "Líneas",
};

// Clock examples of the cardio logger, one per timer state.
const TIMER_TIMES: Record<string, string> = { running: "00:24:18", paused: "00:12:05", idle: "00:00:00" };

// Sample names, one per avatar tone (the tone follows from the name).
const AVATAR_NAMES: Record<string, string> = { sage: "Luis Pérez", terracotta: "Ana López", sand: "Elena Vidal" };

// Chart examples from mockup 04 v2 (weights in kg, weekly strength volume in kg).
const WEIGHTS = [["2026-09-14", 81.9], ["2026-10-05", 81.2], ["2026-10-26", 80.6], ["2026-11-16", 80.1], ["2026-12-07", 79.6], ["2026-12-12", 79.3]].map(([date, value]) => ({ date: String(date), value: Number(value) }));
const TREND = WEIGHTS.slice(1).map((point, index) => ({ date: point.date, value: Number(((point.value + WEIGHTS[index].value) / 2).toFixed(1)) }));
const VOLUMES = [21000, 22400, 21800, 23900, 24100, 25300, 24800, 26200, 27100, 26600, 27400, 30589].map((value, index) => ({ date: new Date(Date.UTC(2026, 8, 21 + 7 * index)).toISOString().slice(0, 10), value }));
const decimal = (value: number) => value.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const whole = (value: number) => value.toLocaleString("es-ES", { maximumFractionDigits: 0 });

function ChartSpecimens() {
  const ids = { weight: useId(), line: useId(), bars: useId() };
  return (
    <>
      <Specimen name="LineChart">
        <Item label="Tendencia y meta">
          <p id={ids.weight}>Peso de 81,9 a 79,3 kg; meta 77,0 kg.</p>
          <LineChart points={WEIGHTS} trend={TREND} goal={{ value: 77, label: "Meta 77,0 kg" }} label="Gráfica de peso en kg" describedBy={ids.weight} format={decimal} unit="kg" />
        </Item>
        <Item label="Puntos unidos">
          <p id={ids.line}>Peso máximo de 85 a 100 kg.</p>
          <LineChart points={[85, 90, 92.5, 95, 100].map((value, index) => ({ date: VOLUMES[index * 2].date, value }))} connect label="Gráfica del peso máximo por sesión en kg" describedBy={ids.line} format={whole} unit="kg" />
        </Item>
      </Specimen>

      <Specimen name="BarChart">
        <Item label="Semana actual destacada">
          <p id={ids.bars}>La semana actual es la de más volumen.</p>
          <BarChart points={VOLUMES} label="Gráfica del volumen semanal en kg" describedBy={ids.bars} format={whole} unit="kg" />
        </Item>
      </Specimen>

      <Specimen name="DataTable">
        <Item label="Ver datos">
          <DataTable caption="Datos de la gráfica de peso" head={["Fecha", "Peso"]} rows={[["12 dic", "79,3 kg"], ["7 dic", "79,6 kg"], ["16 nov", "80,1 kg"]]} />
        </Item>
      </Specimen>
    </>
  );
}

function Specimens() {
  const [segment, setSegment] = useState("dia");
  const [chips, setChips] = useState(["Todos"]);
  const [text, setText] = useState("72,4");
  const [weight, setWeight] = useState<number | null>(76.8);
  const [badText, setBadText] = useState("7,2,4");
  const [dialog, setDialog] = useState<string | null>(null);
  const [choice, setChoice] = useState("fuerza");
  const [checks, setChecks] = useState(["b"]);
  const check = (key: string) => setChecks((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  const close = () => setDialog(null);
  const toggle = (chip: string) => setChips((current) => (current.includes(chip) ? current.filter((item) => item !== chip) : [...current, chip]));
  return (
    <>
      <Specimen name="Button">
        {BUTTON_VARIANTS.map((variant) => (
          <Item key={variant} label={VARIANT_NAMES[variant]}>
            <Button variant={variant}>{VARIANT_NAMES[variant]}</Button>
          </Item>
        ))}
        <Item label="Ocupado">
          <Button variant="primary" busy>Guardar</Button>
        </Item>
        <Item label="Desactivado">
          <Button disabled>Guardar</Button>
        </Item>
        <Item label="Ancho completo">
          <Button variant="primary" wide>Guardar</Button>
        </Item>
      </Specimen>

      <Specimen name="ButtonLink">
        {BUTTON_VARIANTS.map((variant) => (
          <Item key={variant} label={VARIANT_NAMES[variant]}>
            <ButtonLink variant={variant} href="/app/design">{VARIANT_NAMES[variant]}</ButtonLink>
          </Item>
        ))}
      </Specimen>

      <Specimen name="IconButton">
        {ICON_BUTTON_VARIANTS.map((variant) => (
          <Item key={variant} label={VARIANT_NAMES[variant]}>
            <IconButton variant={variant} label={`Buscar (${VARIANT_NAMES[variant].toLowerCase()})`} icon={<Search />} />
          </Item>
        ))}
        <Item label="Desactivado">
          <IconButton label="Eliminar (desactivado)" icon={<Trash2 />} disabled />
        </Item>
      </Specimen>

      <Specimen name="IconFace">
        <Item label="En un enlace">
          <a className="catalog-anchor" href="/app/design" aria-label="Notificaciones (cara elevada)">
            <IconFace icon={<Bell size={24} />} />
          </a>
        </Item>
        <Item label="Página actual">
          <a className="catalog-anchor" href="/app/design" aria-label="Buscar (página actual)" aria-current="page">
            <IconFace icon={<Search size={24} />} />
          </a>
        </Item>
      </Specimen>

      <Specimen name="Avatar">
        {AVATAR_TONES.map((tone) => (
          <Item key={tone} label={VARIANT_NAMES[tone]}>
            <Avatar name={AVATAR_NAMES[tone]} />
          </Item>
        ))}
        <Item label="Perfil, 64 px">
          <Avatar name="María José Pérez" initials="MJ" size="lg" />
        </Item>
      </Specimen>

      <Specimen name="Tooltip">
        <Item label="Al pasar o enfocar">
          <a className="catalog-anchor" href="/app/design" aria-label="Hoy (con etiqueta)">
            <House size={20} aria-hidden="true" />
            <Tooltip>Hoy</Tooltip>
          </a>
        </Item>
      </Specimen>

      <Specimen name="Spinner">
        <Item label="En un botón">
          <Spinner />
        </Item>
        <Item label="Espera en línea">
          <Spinner label="Cargando…" />
        </Item>
      </Specimen>

      <Specimen name="Card">
        {CARD_VARIANTS.map((variant) => (
          <Item key={variant} label={VARIANT_NAMES[variant]}>
            <Card variant={variant}>
              <p className="catalog-text">Tarjeta {VARIANT_NAMES[variant].toLowerCase()}</p>
            </Card>
          </Item>
        ))}
      </Specimen>

      <Specimen name="ListRow">
        <Item label="Filas">
          <Card as="ul" aria-label="Lista de ejemplo">
            <ListRow title="Fila" detail="Detalle" value="76,8 kg" />
            <ListRow title="Con acción" detail="Detalle" action={<IconButton variant="quiet" label="Eliminar fila" icon={<Trash2 />} />} />
            <ListRow title="Con enlace" detail="Toda la fila es un enlace" href="/app/design" />
            <ListRow title="Con botón" detail="Toda la fila es un botón" onSelect={() => {}} action={<IconButton variant="quiet" label="Eliminar fila con botón" icon={<Trash2 />} />} />
            <ListRow title="Seleccionada" detail="Elevada" selected />
          </Card>
        </Item>
      </Specimen>

      <Specimen name="Stat">
        {STAT_SIZES.map((size) => (
          <Item key={size} label={VARIANT_NAMES[size]}>
            <Stat size={size} label="Peso" value="76,8" unit="kg" change="−0,4 kg" goal="Meta 77,0 kg" />
          </Item>
        ))}
        <Item label="Vacía">
          <Stat label="Peso" value={null} unit="kg" />
        </Item>
      </Specimen>

      <Specimen name="Meter">
        <Item label="Dentro del objetivo">
          <Meter label="Energía" value={1480} max={2180} valueText="1.480 de 2.180 kcal" />
        </Item>
        <Item label="Por encima del objetivo">
          <Meter label="Energía" value={2400} max={2180} valueText="2.400 de 2.180 kcal" />
        </Item>
        <Item label="Objetivo alcanzado">
          <Meter goal label="Meta 77,0 kg" value={1} max={1} valueText="Meta alcanzada" />
        </Item>
        <Item label="Vacío">
          <Meter label="Energía" value={null} max={2180} valueText="sin registro" />
        </Item>
      </Specimen>

      <Specimen name="Ring">
        <Item label="Dentro del objetivo">
          <Ring label="Sesiones esta semana" value={2} max={3} valueText="2 de 3 sesiones" figure="2/3" />
        </Item>
        <Item label="Por encima del objetivo">
          <Ring label="Energía" value={2400} max={2180} valueText="2.400 de 2.180 kcal" figure="2.400" />
        </Item>
        <Item label="Objetivo alcanzado">
          <Ring goal label="Sesiones esta semana" value={4} max={3} valueText="4 de 3 sesiones" figure="4/3" />
        </Item>
        <Item label="Vacío">
          <Ring label="Sesiones esta semana" value={null} max={3} valueText="sin registro" />
        </Item>
      </Specimen>

      <Specimen name="Sparkline">
        <Item label="Con meta">
          <div className="catalog-well"><Sparkline values={[81.6, 81.2, 80.9, 80.6, 80.1, 79.8, 79.5, 79.3]} goal={77} /></div>
        </Item>
        <Item label="Sin meta">
          <div className="catalog-well"><Sparkline values={[81.6, 81.2, 80.9, 80.6, 80.1, 79.8, 79.5, 79.3]} /></div>
        </Item>
      </Specimen>

      <Specimen name="MacroLine">
        <Item label="Gramos enteros">
          <MacroLine protein={96} carbs={148} fat={34} digits={0} />
        </Item>
        <Item label="Con fibra">
          <MacroLine protein={96.4} carbs={148.2} fat={34.1} fiber={21.5} />
        </Item>
      </Specimen>

      <ChartSpecimens />

      <Specimen name="Field">
        <Item label="Con ayuda">
          <Field label="Campo" hint="Ayuda bajo el campo" defaultValue="Texto" />
        </Item>
        <Item label="Con error">
          <Field label="Campo" error="Mensaje de error" defaultValue="Texto" />
        </Item>
        <Item label="Desactivado">
          <Field label="Campo" defaultValue="Texto" disabled />
        </Item>
        <Item label="Solo lectura">
          <Field label="Campo" defaultValue="Texto" readOnly />
        </Item>
      </Specimen>

      <Specimen name="Select">
        <Item label="Con ayuda">
          <Select label="Selector" hint="Ayuda bajo el campo" defaultValue="kg">
            <option value="kg">kg</option>
            <option value="lb">lb</option>
          </Select>
        </Item>
        <Item label="Con error">
          <Select label="Selector" error="Mensaje de error" defaultValue="kg">
            <option value="kg">kg</option>
          </Select>
        </Item>
        <Item label="Desactivado">
          <Select label="Selector" defaultValue="kg" disabled>
            <option value="kg">kg</option>
          </Select>
        </Item>
      </Specimen>

      <Specimen name="Textarea">
        <Item label="Crece con el texto">
          <Textarea label="Texto largo" hint="Ayuda bajo el campo" grow defaultValue="Varias líneas de texto" />
        </Item>
        <Item label="Etiqueta oculta y contador">
          <Textarea label="Mensaje" hideLabel grow counter rows={1} maxLength={2000} />
        </Item>
        <Item label="Con error">
          <Textarea label="Texto largo" error="Mensaje de error" defaultValue="Texto" />
        </Item>
        <Item label="Desactivado">
          <Textarea label="Texto largo" defaultValue="Texto" disabled />
        </Item>
      </Specimen>

      <Specimen name="NumberField">
        <Item label="Texto decimal">
          <NumberField label="Peso" unit="kg" value={text} onChange={setText} hint="Coma decimal" />
        </Item>
        <Item label="Número">
          <NumberField label="Peso" unit="kg" value={weight} onValue={setWeight} />
        </Item>
        <Item label="Con error">
          <NumberField label="Peso" unit="kg" value={badText} onChange={setBadText} error="Mensaje de error" />
        </Item>
        <Item label="Desactivado">
          <NumberField label="Peso" unit="kg" value="76,8" onChange={() => {}} disabled />
        </Item>
      </Specimen>

      <Specimen name="Segmented">
        <Item label="Botones">
          <Segmented
            label="Vista de ejemplo"
            value={segment}
            onChange={setSegment}
            options={[
              { value: "dia", label: "Día" },
              { value: "semana", label: "Semana" },
            ]}
          />
        </Item>
        <Item label="Enlaces">
          <Segmented
            label="Secciones de ejemplo"
            value="catalogo"
            options={[
              { value: "catalogo", label: "Catálogo", href: "/app/design" },
              { value: "hoy", label: "Hoy", href: "/app/hoy" },
            ]}
          />
        </Item>
      </Specimen>

      <Specimen name="Tabs">
        <Item label="Flechas, Inicio y Fin">
          <Tabs
            label="Pestañas de ejemplo"
            items={[
              { id: "buscar", label: "Buscar", content: <p className="catalog-text">Panel Buscar</p> },
              { id: "escanear", label: "Escanear", content: <p className="catalog-text">Panel Escanear</p> },
              { id: "manual", label: "Manual", content: <p className="catalog-text">Panel Manual</p> },
            ]}
          />
        </Item>
      </Specimen>

      <Specimen name="Badge">
        {BADGE_TONES.map((tone) => (
          <Item key={tone} label={VARIANT_NAMES[tone]}>
            <Badge tone={tone}>{tone === "count" ? "3" : VARIANT_NAMES[tone]}</Badge>
          </Item>
        ))}
      </Specimen>

      <Specimen name="Chip">
        <Item label="Estático">
          <Chip icon={<Sparkles />}>Fuente</Chip>
        </Item>
        {["Todos", "Propios"].map((chip) => (
          <Item key={chip} label={chips.includes(chip) ? "Seleccionable, elegido" : "Seleccionable"}>
            <Chip selected={chips.includes(chip)} onClick={() => toggle(chip)}>{chip}</Chip>
          </Item>
        ))}
        <Item label="Desactivado">
          <Chip disabled onClick={() => {}}>Archivados</Chip>
        </Item>
      </Specimen>

      <Specimen name="RadioGroup">
        <Item label="Normal">
          <RadioGroup label="RadioGroup" options={[{ value: "fuerza", label: "Fuerza" }, { value: "cardio", label: "Cardio" }]} value={choice} onChange={setChoice} hint="Una opción de varias." />
        </Item>
        <Item label="Desactivado">
          <RadioGroup label="RadioGroup desactivado" options={[{ value: "fuerza", label: "Fuerza" }, { value: "cardio", label: "Cardio" }]} value="fuerza" onChange={() => {}} disabled />
        </Item>
      </Specimen>

      <Specimen name="Dialog">
        <Item label="Hoja inferior en móvil, centrado en escritorio">
          <Button onClick={() => setDialog("dialog")}>Abrir Dialog</Button>
        </Item>
        {dialog === "dialog" && (
          <Dialog title="Dialog" description="Información o una elección entre varias acciones." onClose={close} actions={<Button variant="primary" onClick={close}>Cerrar</Button>} />
        )}
      </Specimen>

      <Specimen name="ConfirmDialog">
        {CONFIRM_TONES.map((tone) => (
          <Item key={tone} label={VARIANT_NAMES[tone]}>
            <Button onClick={() => setDialog(`confirm-${tone}`)}>{`Abrir ConfirmDialog ${VARIANT_NAMES[tone]}`}</Button>
          </Item>
        ))}
        {CONFIRM_TONES.map(
          (tone) =>
            dialog === `confirm-${tone}` && (
              <ConfirmDialog key={tone} title={`ConfirmDialog · ${VARIANT_NAMES[tone]}`} confirmLabel={VARIANT_NAMES[tone]} tone={tone} onConfirm={close} onCancel={close}>
                Una frase con la consecuencia.
              </ConfirmDialog>
            ),
        )}
      </Specimen>

      <Specimen name="Sheet">
        <Item label="Formulario">
          <Button onClick={() => setDialog("sheet")}>Abrir Sheet</Button>
        </Item>
        {dialog === "sheet" && (
          <Sheet
            title="Sheet"
            onClose={close}
            onSubmit={(event) => {
              event.preventDefault();
              close();
            }}
            actions={
              <>
                <Button onClick={close}>Cancelar</Button>
                <Button variant="primary" type="submit">Guardar</Button>
              </>
            }
          >
            <Field label="Campo" data-autofocus defaultValue="" />
          </Sheet>
        )}
      </Specimen>

      <Specimen name="Skeleton">
        {SKELETON_VARIANTS.map((variant) => (
          <Item key={variant} label={VARIANT_NAMES[variant]}>
            <Skeleton variant={variant} label="Cargando…" status={false} />
          </Item>
        ))}
      </Specimen>

      <Specimen name="EmptyState">
        <Item label="Con título, frase y acción">
          <EmptyState
            icon={Dumbbell}
            title="Crea tu primera rutina"
            level={3}
            action={<ButtonLink variant="primary" href="/app/design">Crear rutina</ButtonLink>}
          >
            Reúne tus ejercicios en una rutina para poder empezar una sesión cuando quieras.
          </EmptyState>
        </Item>
      </Specimen>

      <Specimen name="PageHeader">
        <Item label="Solo el título">
          <PageHeader title="Progreso" />
        </Item>
        <Item label="Con subtítulo y acción">
          <PageHeader title="Entreno" subtitle="Objetivo: 3 sesiones por semana">
            <Button variant="tertiary">Editar objetivo</Button>
          </PageHeader>
        </Item>
      </Specimen>

      <Specimen name="Timer">
        {TIMER_STATES.map((state) => (
          <Item key={state} label={VARIANT_NAMES[state]}>
            <Timer label={`Tiempo (${VARIANT_NAMES[state].toLowerCase()})`} time={TIMER_TIMES[state]} state={state} />
          </Item>
        ))}
      </Specimen>

      <Specimen name="ActionBar">
        <Item label="Acción principal y de peligro">
          <ActionBar>
            <Button variant="primary">Primario</Button>
            <Button variant="danger">Peligro</Button>
          </ActionBar>
        </Item>
      </Specimen>

      <Specimen name="Checkbox">
        <Item label="Sin marcar">
          <Checkbox label="Checkbox" checked={checks.includes("a")} onChange={() => check("a")} />
        </Item>
        <Item label="Marcada">
          <Checkbox label="Checkbox" checked={checks.includes("b")} onChange={() => check("b")} />
        </Item>
        <Item label="Desactivada">
          <Checkbox label="Checkbox desactivada" checked disabled onChange={() => {}} />
        </Item>
      </Specimen>

      <Specimen name="Figure">
        <Item label="Con valor y vacía">
          <dl>
            <Figure label="Distancia" value="5,20 km" missing="Sin registro" />
            <Figure label="Pulsaciones medias" value={null} missing="Sin registro" />
          </dl>
        </Item>
      </Specimen>

      <Specimen name="Callout">
        {CALLOUT_TONES.map((tone) => (
          <Item key={tone} label={VARIANT_NAMES[tone]}>
            <Callout tone={tone} title={VARIANT_NAMES[tone]} actions={tone === "error" ? <Button>Reintentar</Button> : undefined}>
              Una frase sobre lo que ha pasado.
            </Callout>
          </Item>
        ))}
      </Specimen>
    </>
  );
}

export function Catalog() {
  return (
    <div className="catalog">
      <PageHeader title="Catálogo de componentes" />
      <div className="catalog-panels">
        <section className="catalog-panel light" aria-label="Claro">
          <h2>Claro</h2>
          <Specimens />
        </section>
        <section className="catalog-panel dark" aria-label="Oscuro">
          <h2>Oscuro</h2>
          <Specimens />
        </section>
      </div>
    </div>
  );
}
