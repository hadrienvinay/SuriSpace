import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

/**
 * Recherche de lieux via l'API Mapbox Geocoding.
 * GET /api/places/geocode?q=Tokyo
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const q = req.nextUrl.searchParams.get('q')?.trim();
  if (!q) return NextResponse.json({ results: [] });

  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) return NextResponse.json({ error: 'Token Mapbox manquant' }, { status: 500 });

  try {
    // Mapbox interprète `;` comme un séparateur de requêtes groupées.
    const query = encodeURIComponent(q).replace(/%3B/gi, '');
    const url =
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json` +
      `?access_token=${encodeURIComponent(token)}` +
      `&language=fr&limit=5&types=country,region,place,locality,poi`;

    // Sans délai maximal, une API lente bloquerait la saisie du formulaire.
    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Mapbox ${res.status}`);

    const data = await res.json();

    const results = (data.features ?? []).map((f: {
      id: string;
      text: string;
      place_name: string;
      center: [number, number];
      place_type: string[];
      properties?: { short_code?: string };
      context?: { id: string; text: string; short_code?: string }[];
    }) => {
      const countryCtx = f.context?.find(c => c.id.startsWith('country'));
      const isCountry = f.place_type?.includes('country');
      // Code ISO 3166-1 alpha-2, utilisé pour colorier le pays sur la carte.
      const rawCode = isCountry ? f.properties?.short_code : countryCtx?.short_code;
      return {
        id: f.id,
        name: f.text,
        country: isCountry ? f.text : (countryCtx?.text ?? ''),
        countryCode: rawCode ? rawCode.split('-')[0].toUpperCase() : null,
        fullName: f.place_name,
        lng: f.center[0],
        lat: f.center[1],
        type: isCountry ? 'PAYS' : f.place_type?.includes('poi') ? 'LIEU' : 'VILLE',
      };
    });

    return NextResponse.json({ results });
  } catch (err) {
    console.error('GET /api/places/geocode error', err);
    return NextResponse.json({ error: 'Erreur lors de la recherche', results: [] }, { status: 500 });
  }
}
