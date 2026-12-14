import type { Metadata } from 'next';
import { InvitationPage } from '../../collaboration/InvitationPage';

export const metadata: Metadata = { title: 'Invitación · FitOS', robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <InvitationPage token={decodeURIComponent(token)} />;
}
