import {RoutineEditor} from '../../../../../routines/RoutineEditor';
export default async function Edit({params}:{params:Promise<{id:string}>}){return <RoutineEditor id={(await params).id}/>;}
