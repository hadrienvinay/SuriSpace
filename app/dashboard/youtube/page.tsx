import prisma from '@/lib/prisma';
import YoutubeClient from './YoutubeClient';

export default async function YoutubePage() {
  const items = await prisma.channel.findMany({ orderBy: { createdAt: 'desc' } });
  return <YoutubeClient items={items} />;
}
