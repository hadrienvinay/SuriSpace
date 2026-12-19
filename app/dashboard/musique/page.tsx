import prisma from '@/lib/prisma';
import MusiqueClient from './MusiqueClient';

export default async function MusiquePage() {
  const albums = await prisma.album.findMany({ orderBy: { createdAt: 'desc' } });
  return <MusiqueClient albums={albums} />;
}
