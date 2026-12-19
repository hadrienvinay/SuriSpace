import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const items = await prisma.website.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(items);
  } catch (err) {
    console.error('GET /api/websites error', err);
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

    const website = await prisma.website.create({
      data: {
        name,
        url,
        category: category || 'AUTRE',
        description: description || null,
        rating: rating ? Number(rating) : null,
        notes: notes || null,
      },
    });

    return NextResponse.json({ message: 'Site ajouté avec succès', website });
  } catch (err) {
    console.error('POST /api/websites error', err);
    return NextResponse.json({ error: 'Erreur lors de la création' }, { status: 500 });
  }
}
