import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const id = Number((await params).id);
    await prisma.film.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/films/[id] error', err);
    return NextResponse.json({ error: 'Erreur lors de la suppression' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const id = Number((await params).id);
    const body = await req.json();
    const { title, director, date, dateSeen, type, rating, notes } = body;

    const film = await prisma.film.update({
      where: { id },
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

    return NextResponse.json({ message: 'Film mis à jour', film });
  } catch (err) {
    console.error('PUT /api/films/[id] error', err);
    return NextResponse.json({ error: 'Erreur lors de la mise à jour' }, { status: 500 });
  }
}
