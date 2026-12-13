import { PageHeader } from '../../ui';
import {Body} from '../../progress/Body';
import {CardioProgress} from '../../progress/CardioProgress';
import {ExerciseProgression} from '../../progress/ExerciseProgression';
import {ProgressSegments} from '../../progress/ProgressSegments';
import {Records} from '../../progress/Records';
import {resolveSegment} from '../../progress/segment';
import {WeekProgress} from '../../progress/WeekProgress';
import {WeeklyVolume} from '../../progress/WeeklyVolume';
import '../../progress/training.css';
export default async function Page({searchParams}:{searchParams:Promise<{segmento?:string|string[]}>}){
 const segment=resolveSegment((await searchParams).segmento);
 return <><PageHeader title="Progreso" /><ProgressSegments segment={segment}/>{segment==='cuerpo'?<Body/>:<div className="training"><div className="training-column"><WeekProgress/><WeeklyVolume/><CardioProgress/></div><div className="training-column"><Records/><ExerciseProgression/></div></div>}</>;
}
