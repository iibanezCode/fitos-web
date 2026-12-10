import {Body} from '../../progress/Body';
import {ProgressSegments} from '../../progress/ProgressSegments';
import {resolveSegment} from '../../progress/segment';
import {WeekProgress} from '../../progress/WeekProgress';
export default async function Page({searchParams}:{searchParams:Promise<{segmento?:string|string[]}>}){
 const segment=resolveSegment((await searchParams).segmento);
 return <><h1>Progreso</h1><ProgressSegments segment={segment}/>{segment==='cuerpo'?<Body/>:<WeekProgress/>}</>;
}
