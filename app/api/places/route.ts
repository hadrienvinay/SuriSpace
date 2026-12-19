import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const places = await prisma.place.findMany({ orderBy: [{ year: 'desc' }, { createdAt: 'desc' }] });
    return NextResponse.json(places);
  } catch (err) {
    console.error('GET /api/places error', err);
    return NextResponse.json({ error: 'Erreur lors de la récupération des lieux' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { name, country, countryCode, type, lat, lng, year, notes, favorite } = body;

    if (!name || lat === undefined || lat === null || lng === undefined || lng === null) {
      return NextResponse.json({ error: 'Nom et coordonnées sont requis' }, { status: 400 });
    }

    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      return NextResponse.json({ error: 'Latitude invalide (-90 à 90)' }, { status: 400 });
    }
    if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      return NextResponse.json({ error: 'Longitude invalide (-180 à 180)' }, { status: 400 });
    }

    const place = await prisma.place.create({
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

    return NextResponse.json({ message: 'Lieu ajouté avec succès', place });
  } catch (err) {
    console.error('POST /api/places error', err);
    return NextResponse.json({ error: 'Erreur lors de la création du lieu' }, { status: 500 });
  }
}
