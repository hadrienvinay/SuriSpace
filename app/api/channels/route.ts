import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const items = await prisma.channel.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(items);
  } catch (err) {
    console.error('GET /api/channels error', err);
    return NextResponse.json({ error: 'Erreur lors de la récupération' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { name, url, category, description, rating, notes } = body;

    if (!name || !url) {
      return NextResponse.json({ error: 'Nom et URL sont requis' }, { status: 400 });
    }

    const channel = await prisma.channel.create({
      data: {
        name,
        url,
        category: category || 'AUTRE',
        description: description || null,
        rating: rating ? Number(rating) : null,
        notes: notes || null,
      },
    });

    return NextResponse.json({ message: 'Chaîne ajoutée avec succès', channel });
  } catch (err) {
    console.error('POST /api/channels error', err);
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}
