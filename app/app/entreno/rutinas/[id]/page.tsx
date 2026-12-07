import {RoutineDetail} from '../../../../routines/RoutineDetail';
export default async function Detail({params}:{params:Promise<{id:string}>}){return <RoutineDetail id={(await params).id}/>;}
