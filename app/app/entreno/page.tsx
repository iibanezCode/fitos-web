import { SegmentedControl } from "../../shell/SegmentedControl";
import {DraftBanner} from "../../sessions/DraftBanner";
import { RoutineList } from "../../routines/RoutineList";
import { SessionHistory } from "../../history/SessionHistory";
import { resolveSegment } from "./segment";
export default async function Entreno({ searchParams }: { searchParams: Promise<{ segmento?: string | string[] }> }) {
 const segment=resolveSegment((await searchParams).segmento);
 return <><h1>Entreno</h1><DraftBanner/><SegmentedControl segment={segment}/>{segment==='rutinas'?<RoutineList/>:<SessionHistory/>}</>;
}
