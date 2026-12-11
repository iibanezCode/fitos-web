import type { Metadata } from 'next';
import { PublicProfile } from '../../community/PublicProfile';

export const metadata: Metadata = { title: 'Perfil · FitOS', robots: { index: false, follow: false } };

export default async function PublicProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return <PublicProfile handle={decodeURIComponent(handle)} />;
}
