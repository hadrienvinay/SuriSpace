import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const items = await prisma.album.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(items);
  } catch (err) {
    console.error('GET /api/albums error', err);
    return NextResponse.json({ error: 'Erreur lors de la récupération' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { title, artist, date, dateHeard, genre, rating, notes } = body;

    if (!title || !artist || !date || !dateHeard) {
      return NextResponse.json({ error: "Titre, artiste, année et date d'écoute sont requis" }, { status: 400 });
    }

    const album = await prisma.album.create({
      data: {
        title,
        artist,
        date,
        dateHeard,
        genre: genre || null,
        rating: rating ? Number(rating) : null,
        notes: notes || null,
      },
    });

    return NextResponse.json({ message: 'Album ajouté avec succès', album });
  } catch (err) {
    console.error('POST /api/albums error', err);
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}
