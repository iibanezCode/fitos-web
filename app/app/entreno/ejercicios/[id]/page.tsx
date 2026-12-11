import {ExerciseDetail} from '../../../../exercises/ExerciseDetail';
export default async function Detail({params}:{params:Promise<{id:string}>}){return <ExerciseDetail id={(await params).id}/>;}
