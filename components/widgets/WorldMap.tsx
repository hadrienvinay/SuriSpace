'use client';

import { useState, useMemo, useCallback } from 'react';
import Map, { Marker, Popup, Source, Layer, NavigationControl } from 'react-map-gl/mapbox';
import type {
  FillLayerSpecification,
  LineLayerSpecification,
  ExpressionSpecification,
  MapLayerMouseEvent,
} from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { typeColor, type Place } from '@/components/modal/PlaceFormModal';

interface Props {
  places: Place[];
  height?: number;
  selectedId?: number | null;
  onSelect?: (place: Place | null) => void;
  /** Colorier les pays visités (défaut: true) */
  showCountries?: boolean;
}

/** Palette du plus clair (1 lieu) au plus soutenu (5+ lieux). */
const FILL_SHADES = ['#1E3A5F', '#1D4E7A', '#1C6B96', '#17A2A8', '#2BC9A0'];

export default function WorldMap({
  places,
  height = 520,
  selectedId,
  onSelect,
  showCountries = true,
}: Props) {
  const [internal, setInternal] = useState<Place | null>(null);
  const [hoveredCountry, setHoveredCountry] = useState<{
    code: string; name: string; count: number; lat: number; lng: number;
  } | null>(null);

  const selected = selectedId != null
    ? places.find(p => p.id === selectedId) ?? null
    : internal;

  const select = (p: Place | null) => {
    setInternal(p);
    onSelect?.(p);
  };

  /**
   * Agrège en un seul passage : nombre de lieux et libellé par code ISO.
   * `globalThis.Map` car le composant Mapbox importé masque le Map natif.
   */
  const { countryCounts, countryNames, visitedCodes } = useMemo(() => {
    const counts = new globalThis.Map<string, number>();
    const names  = new globalThis.Map<string, string>();
    for (const p of places) {
      if (!p.countryCode) continue;
      const code = p.countryCode.toUpperCase();
      counts.set(code, (counts.get(code) ?? 0) + 1);
      if (p.country && !names.has(code)) names.set(code, p.country);
    }
    return { countryCounts: counts, countryNames: names, visitedCodes: [...counts.keys()] };
  }, [places]);

  /**
   * Le tileset superpose un polygone par point de vue géopolitique : dans les
   * zones disputées un même pays apparaît jusqu'à 3 fois (IN, RU…), et les
   * remplissages se cumuleraient en le fonçant à tort. On ne garde donc que la
   * vue « all » et celle de référence.
   */
  const worldviewFilter: ExpressionSpecification = useMemo(() => [
    'all',
    ['==', ['get', 'disputed'], 'false'],
    ['any',
      ['==', 'all', ['get', 'worldview']],
      ['in', 'US', ['get', 'worldview']],
    ],
    ['in', ['get', 'iso_3166_1'], ['literal', visitedCodes]],
  ], [visitedCodes]);

  /** Associe à chaque code ISO la teinte de son nombre de lieux. */
  const fillColorExpr: ExpressionSpecification | string = useMemo(() => {
    if (!visitedCodes.length) return 'transparent';
    const branches: string[] = [];
    for (const [code, count] of countryCounts) {
      branches.push(code, FILL_SHADES[Math.min(count, FILL_SHADES.length) - 1]);
    }
    return ['match', ['get', 'iso_3166_1'], ...branches, 'transparent'] as unknown as ExpressionSpecification;
  }, [countryCounts, visitedCodes]);

  const fillLayer: FillLayerSpecification = useMemo(() => ({
    id: 'visited-countries-fill',
    type: 'fill',
    source: 'country-boundaries',
    'source-layer': 'country_boundaries',
    filter: worldviewFilter,
    paint: {
      'fill-color': fillColorExpr,
      'fill-opacity': 0.5,
    },
  }), [fillColorExpr, worldviewFilter]);

  const lineLayer: LineLayerSpecification = useMemo(() => ({
    id: 'visited-countries-line',
    type: 'line',
    source: 'country-boundaries',
    'source-layer': 'country_boundaries',
    filter: worldviewFilter,
    paint: {
      'line-color': '#5EEAD4',
      'line-width': 1,
      'line-opacity': 0.65,
    },
  }), [worldviewFilter]);

  /**
   * `onMouseMove` tire à chaque pixel : on ne met l'état à jour que lorsque le
   * pays survolé change réellement, sinon le composant se re-rendrait en continu.
   */
  const handleMouseMove = useCallback((e: MapLayerMouseEvent) => {
    const f = e.features?.[0];
    if (!f) {
      setHoveredCountry(prev => (prev === null ? prev : null));
      return;
    }
    const code = String(f.properties?.iso_3166_1 ?? '');
    setHoveredCountry(prev => {
      if (prev?.code === code) return prev;
      return {
        code,
        name: countryNames.get(code) ?? String(f.properties?.name_en ?? code),
        count: countryCounts.get(code) ?? 0,
        lat: e.lngLat.lat,
        lng: e.lngLat.lng,
      };
    });
  }, [countryNames, countryCounts]);

  const clearHover = useCallback(() => {
    setHoveredCountry(prev => (prev === null ? prev : null));
  }, []);

  /** Clic sur un pays colorié : cadre la vue sur les lieux qu'il contient. */
  const handleClick = useCallback((e: MapLayerMouseEvent) => {
    const f = e.features?.[0];
    if (!f) return;
    const code = String(f.properties?.iso_3166_1 ?? '');
    const inCountry = places.filter(p => p.countryCode?.toUpperCase() === code);
    if (!inCountry.length) return;

    if (inCountry.length === 1) {
      e.target.flyTo({ center: [inCountry[0].lng, inCountry[0].lat], zoom: 6, duration: 1200 });
      return;
    }
    const lngs = inCountry.map(p => p.lng);
    const lats = inCountry.map(p => p.lat);
    e.target.fitBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: 80, maxZoom: 7, duration: 1200 },
    );
  }, [places]);

  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  if (!token) {
    return (
      <div
        className="rounded-2xl flex items-center justify-center"
        style={{ height, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.35)', fontSize: 13 }}
      >
        Token Mapbox manquant (NEXT_PUBLIC_MAPBOX_TOKEN)
      </div>
    );
  }

  const interactiveLayers = showCountries && visitedCodes.length ? ['visited-countries-fill'] : [];

  return (
    <div className="rounded-2xl overflow-hidden relative" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
      <Map
        mapboxAccessToken={token}
        initialViewState={{ latitude: 25, longitude: 10, zoom: 1.4 }}
        style={{ width: '100%', height }}
        cursor={hoveredCountry ? 'pointer' : 'grab'}
        mapStyle="mapbox://styles/mapbox/dark-v11"
        projection={{ name: 'globe' }}
        interactiveLayerIds={interactiveLayers}
        onMouseMove={handleMouseMove}
        onClick={handleClick}
        onMouseLeave={clearHover}
        onLoad={e => {
          e.target.setFog({
            color: 'rgb(12, 16, 34)',
            'high-color': 'rgb(36, 50, 92)',
            'horizon-blend': 0.03,
            'space-color': 'rgb(4, 6, 16)',
            'star-intensity': 0.5,
          });
        }}
      >
        <NavigationControl position="top-right" showCompass={false} />

        {/* Pays visités — tileset public Mapbox Countries v1 */}
        {showCountries && visitedCodes.length > 0 && (
          <Source id="country-boundaries" type="vector" url="mapbox://mapbox.country-boundaries-v1">
            <Layer {...fillLayer} beforeId="waterway-label" />
            <Layer {...lineLayer} beforeId="waterway-label" />
          </Source>
        )}

        {places.map(p => {
          const color = typeColor(p.type);
          const isActive = selected?.id === p.id;
          return (
            <Marker
              key={p.id}
              latitude={p.lat}
              longitude={p.lng}
              anchor="center"
              onClick={ev => {
                ev.originalEvent.stopPropagation();
                select(p);
              }}
            >
              <div
                style={{
                  width: isActive ? 16 : 11,
                  height: isActive ? 16 : 11,
                  borderRadius: '50%',
                  background: color,
                  border: `2px solid ${p.favorite ? '#FBBF24' : 'rgba(255,255,255,0.85)'}`,
                  boxShadow: `0 0 ${isActive ? 16 : 8}px ${color}`,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                title={p.name}
              />
            </Marker>
          );
        })}

        {selected && (
          <Popup
            latitude={selected.lat}
            longitude={selected.lng}
            anchor="bottom"
            offset={14}
            closeButton={false}
            onClose={() => select(null)}
            maxWidth="260px"
          >
            <div style={{ fontFamily: "'Exo 2', sans-serif", padding: '2px 4px' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#0b1020' }}>
                {selected.favorite && <span style={{ color: '#F59E0B' }}>★ </span>}
                {selected.name}
              </div>
              <div style={{ fontSize: 12, color: '#475569' }}>
                {selected.country}
                {selected.year ? ` · ${selected.year}` : ''}
              </div>
              {selected.notes && (
                <div style={{ fontSize: 12, color: '#334155', marginTop: 4 }}>
                  {selected.notes}
                </div>
              )}
            </div>
          </Popup>
        )}

        {hoveredCountry && !selected && (
          <Popup
            latitude={hoveredCountry.lat}
            longitude={hoveredCountry.lng}
            anchor="bottom"
            offset={10}
            closeButton={false}
            closeOnClick={false}
            maxWidth="200px"
          >
            <div style={{ fontFamily: "'Exo 2', sans-serif", padding: '1px 3px' }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#0b1020' }}>
                {hoveredCountry.name}
              </div>
              <div style={{ fontSize: 11, color: '#475569' }}>
                {hoveredCountry.count} lieu{hoveredCountry.count > 1 ? 'x' : ''} visité{hoveredCountry.count > 1 ? 's' : ''}
              </div>
            </div>
          </Popup>
        )}
      </Map>

      {/* Légende d'intensité */}
      {showCountries && visitedCodes.length > 0 && (
        <div
          className="absolute bottom-3 left-3 rounded-xl px-3 py-2 flex items-center gap-2"
          style={{ background: 'rgba(8,12,28,0.85)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)' }}
        >
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Lieux
          </span>
          <div className="flex items-center gap-1">
            {FILL_SHADES.map((c, i) => (
              <span
                key={c}
                title={i === FILL_SHADES.length - 1 ? `${i + 1}+` : String(i + 1)}
                style={{ width: 16, height: 9, borderRadius: 2, background: c, opacity: 0.85, display: 'block' }}
              />
            ))}
          </div>
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>
            1 → {FILL_SHADES.length}+
          </span>
        </div>
      )}
    </div>
  );
}
