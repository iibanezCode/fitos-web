import {SessionDetail} from '../../../../history/SessionDetail';
export default async function Detail({params}:{params:Promise<{id:string}>}){return <SessionDetail id={(await params).id}/>;}
