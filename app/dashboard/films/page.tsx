import prisma from '@/lib/prisma';
import FilmsClient from './FilmsClient';

export default async function FilmsPage() {
  const films = await prisma.film.findMany({ orderBy: { createdAt: 'desc' } });
  return <FilmsClient films={films} />;
}
