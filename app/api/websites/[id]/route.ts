import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const id = Number((await params).id);
    await prisma.website.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/websites/[id] error', err);
    return NextResponse.json({ error: 'Erreur lors de la suppression' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const id = Number((await params).id);
    const body = await req.json();
    const { name, url, category, description, rating, notes } = body;

    const website = await prisma.website.update({
      where: { id },
      data: {
        name,
        url,
        category: category || 'AUTRE',
        description: description || null,
        rating: rating ? Number(rating) : null,
        notes: notes || null,
      },
    });

    return NextResponse.json({ message: 'Mis à jour', website });
  } catch (err) {
    console.error('PUT /api/websites/[id] error', err);
    return NextResponse.json({ error: 'Erreur lors de la mise à jour' }, { status: 500 });
  }
}
