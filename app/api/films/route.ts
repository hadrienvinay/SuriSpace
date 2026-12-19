import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const films = await prisma.film.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(films);
  } catch (err) {
    console.error('GET /api/films error', err);
    return NextResponse.json({ error: 'Erreur lors de la récupération des films' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { title, director, date, dateSeen, type, rating, notes } = body;

    if (!title || !director || !date || !dateSeen) {
      return NextResponse.json({ error: 'Titre, réalisateur, date et date de visionnage sont requis' }, { status: 400 });
    }

    const film = await prisma.film.create({
      data: {
        title,
        director,
        date,
        dateSeen,
        type: type || 'FILM',
        rating: rating ? Number(rating) : null,
        notes: notes || null,
      },
    });

    return NextResponse.json({ message: 'Film ajouté avec succès', film });
  } catch (err) {
    console.error('POST /api/films error', err);
    return NextResponse.json({ error: 'Erreur lors de la création du film' }, { status: 500 });
  }
}
