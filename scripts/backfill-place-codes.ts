/**
 * Renseigne `countryCode` (ISO 3166-1 alpha-2) sur les lieux qui n'en ont pas,
 * par géocodage inverse Mapbox à partir de leurs coordonnées.
 *
 *   npx tsx scripts/backfill-place-codes.ts          # aperçu, n'écrit rien
 *   npx tsx scripts/backfill-place-codes.ts --write  # applique les changements
 */
import prisma from '../lib/prisma';

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const WRITE = process.argv.includes('--write');

async function reverseGeocode(lat: number, lng: number) {
  const url =
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json` +
    `?access_token=${TOKEN}&types=country&language=fr&limit=1`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Mapbox ${res.status}`);

  const data = await res.json();
  const f = data.features?.[0];
  if (!f) return null;

  const code = f.properties?.short_code;
  return {
    code: code ? String(code).split('-')[0].toUpperCase() : null,
    name: f.text as string,
  };
}

async function main() {
  if (!TOKEN) {
    console.error('NEXT_PUBLIC_MAPBOX_TOKEN manquant dans .env');
    process.exit(1);
  }

  const places = await prisma.place.findMany({
    where: { countryCode: null },
    orderBy: { id: 'asc' },
  });

  if (!places.length) {
    console.log('Tous les lieux ont déjà un code pays.');
    await prisma.$disconnect();
    return;
  }

  console.log(`${places.length} lieu(x) sans code pays.`);
  console.log(WRITE ? 'Mode écriture.\n' : 'Aperçu — relance avec --write pour appliquer.\n');

  let updated = 0;
  let failed = 0;

  for (const p of places) {
    try {
      const geo = await reverseGeocode(p.lat, p.lng);

      if (!geo?.code) {
        console.log(`  ?  ${p.name} — aucun pays trouvé`);
        failed++;
        continue;
      }

      // Le nom du pays n'est complété que s'il manque, pour ne pas écraser
      // une saisie manuelle de l'utilisateur.
      const data: { countryCode: string; country?: string } = { countryCode: geo.code };
      if (!p.country) data.country = geo.name;

      if (WRITE) await prisma.place.update({ where: { id: p.id }, data });

      const countryNote = data.country ? ` (pays renseigné: ${geo.name})` : '';
      console.log(`  ✓  ${p.name} → ${geo.code}${countryNote}`);
      updated++;

      // Respecte la limite de débit de l'API Mapbox.
      await new Promise(r => setTimeout(r, 120));
    } catch (err) {
      console.log(`  ✗  ${p.name} — ${err instanceof Error ? err.message : 'erreur'}`);
      failed++;
    }
  }

  console.log(
    `\n${updated} lieu(x) ${WRITE ? 'mis à jour' : 'à mettre à jour'}` +
    (failed ? `, ${failed} échec(s).` : '.')
  );
  if (!WRITE && updated) console.log('Relance avec --write pour appliquer.');

  await prisma.$disconnect();
}

main();
