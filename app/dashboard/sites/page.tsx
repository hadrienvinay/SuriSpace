import prisma from '@/lib/prisma';
import SitesClient from './SitesClient';

export default async function SitesPage() {
  const items = await prisma.website.findMany({ orderBy: { createdAt: 'desc' } });
  return <SitesClient items={items} />;
}
