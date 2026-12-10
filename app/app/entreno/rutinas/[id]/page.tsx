import {RoutineDetail} from '../../../../routines/RoutineDetail';
export default async function Detail({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{duplicada?:string|string[]}>}){return <RoutineDetail id={(await params).id} duplicated={(await searchParams).duplicada==='1'}/>;}
