import prisma from '@/lib/prisma';
import MondeClient from './MondeClient';

export default async function MondePage() {
  const places = await prisma.place.findMany({
    orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
  });
  return <MondeClient places={places} />;
}
