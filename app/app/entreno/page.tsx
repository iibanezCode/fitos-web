import { PageHeader } from "../../ui";
import { SegmentedControl } from "../../shell/SegmentedControl";
import {EntrenoHero} from "../../sessions/EntrenoHero";
import { RoutineList } from "../../routines/RoutineList";
import { SessionHistory } from "../../history/SessionHistory";
import {WeekSummary} from "../../progress/WeekSummary";
import { resolveSegment } from "./segment";
export default async function Entreno({ searchParams }: { searchParams: Promise<{ segmento?: string | string[] }> }) {
 const segment=resolveSegment((await searchParams).segmento);
 return <><PageHeader title="Entreno" /><EntrenoHero/><WeekSummary/><SegmentedControl segment={segment}/>{segment==='rutinas'?<RoutineList/>:<SessionHistory/>}</>;
}
