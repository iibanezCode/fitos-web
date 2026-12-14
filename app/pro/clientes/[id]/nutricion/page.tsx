import { ClientFile } from '../../../../professional/ClientFile';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <ClientFile id={(await params).id} tab="nutricion" />; }
