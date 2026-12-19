import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const id = Number((await params).id);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: 'Identifiant invalide' }, { status: 400 });
    }
    await prisma.place.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/places/[id] error', err);
    return NextResponse.json({ error: 'Erreur lors de la suppression' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const id = Number((await params).id);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: 'Identifiant invalide' }, { status: 400 });
    }

    const body = await req.json();
    const { name, country, countryCode, type, lat, lng, year, notes, favorite } = body;

    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      return NextResponse.json({ error: 'Latitude invalide (-90 à 90)' }, { status: 400 });
    }
    if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      return NextResponse.json({ error: 'Longitude invalide (-180 à 180)' }, { status: 400 });
    }

    const place = await prisma.place.update({
      where: { id },
      data: {
        name,
        country: country || '',
        countryCode: countryCode ? String(countryCode).toUpperCase() : null,
        type: type || 'VILLE',
        lat: latNum,
        lng: lngNum,
        year: year ? Number(year) : null,
        notes: notes || null,
        favorite: Boolean(favorite),
      },
    });

    return NextResponse.json({ message: 'Lieu mis à jour', place });
  } catch (err) {
    console.error('PUT /api/places/[id] error', err);
    return NextResponse.json({ error: 'Erreur lors de la mise à jour' }, { status: 500 });
  }
}
