'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PlaceFormModal, { PLACE_TYPES, typeColor, type Place } from '@/components/modal/PlaceFormModal';

const WorldMap = dynamic(() => import('@/components/widgets/WorldMap'), {
  ssr: false,
  loading: () => (
    <div
      className="rounded-2xl flex items-center justify-center"
      style={{ height: 520, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.3)', fontSize: 13 }}
    >
      Chargement de la carte…
    </div>
  ),
});

type SortKey = 'name' | 'country' | 'type' | 'year';
type SortDir = 'asc' | 'desc';

const COLUMNS: { label: string; key: SortKey | null }[] = [
  { label: 'Lieu',   key: 'name'    },
  { label: 'Pays',   key: 'country' },
  { label: 'Type',   key: 'type'    },
  { label: 'Année',  key: 'year'    },
  { label: 'Notes',  key: null      },
  { label: '',       key: null      },
];

export default function MondeClient({ places: initialPlaces }: { places: Place[] }) {
  const [places, setPlaces]         = useState(initialPlaces);
  const [modalOpen, setModalOpen]   = useState(false);
  const [editPlace, setEditPlace]   = useState<Place | null>(null);
  const [search, setSearch]         = useState('');
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showCountries, setShowCountries] = useState(true);
  const [sortKey, setSortKey]       = useState<SortKey | null>(null);
  const [sortDir, setSortDir]       = useState<SortDir>('asc');
  const router = useRouter();

  // Stats agrégées en un seul passage plutôt qu'un balayage par métrique.
  const { countries, favorites, years, typeCounts } = useMemo(() => {
    const seenCountries = new Set<string>();
    const counts = new Map<string, number>();
    let favs = 0;
    let min = Infinity;
    let max = -Infinity;

    for (const p of places) {
      const key = p.countryCode || p.country;
      if (key) seenCountries.add(key);
      if (p.favorite) favs++;
      if (p.year != null) {
        if (p.year < min) min = p.year;
        if (p.year > max) max = p.year;
      }
      counts.set(p.type, (counts.get(p.type) ?? 0) + 1);
    }

    return {
      countries: seenCountries.size,
      favorites: favs,
      years: min === Infinity ? null : { min, max },
      typeCounts: counts,
    };
  }, [places]);

  const handleDelete = async (place: Place) => {
    if (!confirm(`Supprimer "${place.name}" ?`)) return;
    setDeletingId(place.id);
    await fetch(`/api/places/${place.id}`, { method: 'DELETE' });
    setPlaces(prev => prev.filter(p => p.id !== place.id));
    setDeletingId(null);
    router.refresh();
  };

  const handleSaved = (saved: Place) => {
    if (editPlace) setPlaces(prev => prev.map(p => (p.id === saved.id ? { ...p, ...saved } : p)));
    else           setPlaces(prev => [saved, ...prev]);
  };

  const openEdit = (place: Place) => {
    setEditPlace(place);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditPlace(null);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q && !typeFilter) return places;
    return places.filter(p => {
      if (typeFilter && p.type !== typeFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        (p.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [places, search, typeFilter]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      const av = a[sortKey] ?? '';
      const bv = b[sortKey] ?? '';
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filtered, sortKey, sortDir]);

  const stats = [
    { label: 'Lieux',       value: places.length, color: '#60A5FA' },
    { label: 'Pays',        value: countries,     color: '#34D399' },
    { label: 'Coups de cœur', value: favorites,   color: '#FBBF24' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-10" style={{ fontFamily: "'Exo 2', 'Space Grotesk', sans-serif" }}>

      {/* Back + Header */}
      <div className="mb-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm mb-4 transition-colors"
          style={{ color: 'rgba(255,255,255,0.35)' }}
          onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.7)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
        >
          ← Dashboard
        </Link>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight mb-1">
              Mon Monde 🌍
            </h1>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
              {places.length} lieu{places.length > 1 ? 'x' : ''} · {countries} pays
              {years && ` · ${years.min}–${years.max}`}
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm transition-all hover:brightness-110"
            style={{ background: 'linear-gradient(135deg, #2563EB, #7C3AED)' }}
          >
            + Ajouter une destination
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {stats.map(s => (
          <div
            key={s.label}
            className="rounded-2xl px-4 py-3"
            style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            <div style={{ fontSize: 24, fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Carte */}
      <div className="mb-6">
        <div className="flex items-center justify-end mb-2">
          <button
            onClick={() => setShowCountries(v => !v)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            style={{
              background: showCountries ? 'rgba(45,212,191,0.18)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${showCountries ? 'rgba(45,212,191,0.45)' : 'rgba(255,255,255,0.1)'}`,
              color: showCountries ? '#5EEAD4' : 'rgba(255,255,255,0.45)',
            }}
          >
            {showCountries ? '◼ Pays coloriés' : '◻ Pays coloriés'}
          </button>
        </div>
        <WorldMap
          places={filtered}
          selectedId={selectedId}
          showCountries={showCountries}
          onSelect={p => setSelectedId(p?.id ?? null)}
        />
      </div>

      {/* Filtres */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Rechercher un lieu, un pays…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/30 outline-none transition-all"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            width: 280,
          }}
          onFocus={e => (e.currentTarget.style.borderColor = 'rgba(96,165,250,0.4)')}
          onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
        />
        <button
          onClick={() => setTypeFilter(null)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
          style={{
            background: !typeFilter ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: !typeFilter ? '#fff' : 'rgba(255,255,255,0.45)',
          }}
        >
          Tous
        </button>
        {PLACE_TYPES.map(t => {
          const active = typeFilter === t.value;
          const count = typeCounts.get(t.value) ?? 0;
          if (!count) return null;
          return (
            <button
              key={t.value}
              onClick={() => setTypeFilter(active ? null : t.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: active ? t.color + '25' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${active ? t.color + '60' : 'rgba(255,255,255,0.1)'}`,
                color: active ? t.color : 'rgba(255,255,255,0.45)',
              }}
            >
              {t.label} {count}
            </button>
          );
        })}
      </div>

      {/* Table */}
      {places.length === 0 ? (
        <div
          className="rounded-2xl p-16 text-center"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div style={{ fontSize: 48, marginBottom: 16 }}>🌍</div>
          <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 20 }}>
            Aucun lieu enregistré — ajoute ta première destination !
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm"
            style={{ background: 'linear-gradient(135deg, #2563EB, #7C3AED)' }}
          >
            + Ajouter une destination
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14, padding: '40px 0', textAlign: 'center' }}>
          Aucun résultat
        </p>
      ) : (
        <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                {COLUMNS.map((col, i) => (
                  <th
                    key={col.label + i}
                    className="px-4 py-3 text-left font-semibold uppercase tracking-wider"
                    style={{
                      fontSize: 11,
                      color: col.key && sortKey === col.key ? 'rgba(96,165,250,0.9)' : 'rgba(255,255,255,0.28)',
                      whiteSpace: 'nowrap',
                      cursor: col.key ? 'pointer' : 'default',
                      userSelect: 'none',
                      transition: 'color 0.15s',
                    }}
                    onClick={() => col.key && handleSort(col.key)}
                  >
                    {col.label}
                    {col.key && (
                      <span style={{ marginLeft: 4, opacity: sortKey === col.key ? 1 : 0.3, fontSize: 10 }}>
                        {sortKey === col.key ? (sortDir === 'asc' ? '▲' : '▼') : '⬍'}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((place, i) => {
                const color = typeColor(place.type);
                const isSel = selectedId === place.id;
                const baseBg = i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)';
                return (
                  <tr
                    key={place.id}
                    className="group transition-colors"
                    style={{
                      background: isSel ? 'rgba(96,165,250,0.1)' : baseBg,
                      borderTop: i > 0 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                      cursor: 'pointer',
                    }}
                    onClick={() => setSelectedId(isSel ? null : place.id)}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(96,165,250,0.06)')}
                    onMouseLeave={e => (e.currentTarget.style.background = isSel ? 'rgba(96,165,250,0.1)' : baseBg)}
                  >
                    <td className="px-4 py-3 font-medium text-white" style={{ whiteSpace: 'nowrap' }}>
                      <span style={{
                        display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                        background: color, marginRight: 8, boxShadow: `0 0 6px ${color}`,
                      }} />
                      {place.favorite && <span style={{ color: '#F59E0B', marginRight: 4 }}>★</span>}
                      {place.name}
                    </td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}>
                      {place.country || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span style={{
                        background: color + '18', border: `1px solid ${color}40`, color,
                        borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
                      }}>
                        {PLACE_TYPES.find(t => t.value === place.type)?.label ?? place.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono" style={{ color: 'rgba(255,255,255,0.35)', fontSize: 12 }}>
                      {place.year ?? '—'}
                    </td>
                    <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {place.notes || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={e => { e.stopPropagation(); openEdit(place); }}
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          style={{
                            background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.25)',
                            color: '#60A5FA', borderRadius: 6, padding: '2px 10px', fontSize: 11,
                            cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap',
                          }}
                        >
                          Modifier
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); handleDelete(place); }}
                          disabled={deletingId === place.id}
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          style={{
                            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                            color: '#f87171', borderRadius: 6, padding: '2px 10px', fontSize: 11,
                            cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap',
                          }}
                        >
                          {deletingId === place.id ? '…' : 'Supprimer'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PlaceFormModal
        isOpen={modalOpen}
        onClose={closeModal}
        editPlace={editPlace}
        onSaved={handleSaved}
      />
    </div>
  );
}
