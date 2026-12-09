import {RoutineEditor} from '../../../../routines/RoutineEditor';
export default async function Nueva({searchParams}:{searchParams:Promise<{ai_action?:string|string[]}>}){const params=await searchParams;return <RoutineEditor actionId={typeof params.ai_action==='string'?params.ai_action:undefined}/>;}
