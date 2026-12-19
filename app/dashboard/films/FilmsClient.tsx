'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import FilmFormModal, { type Film } from '@/components/modal/FilmFormModal';

type SortKey = 'title' | 'director' | 'date' | 'dateSeen' | 'rating' | 'type';
type SortDir = 'asc' | 'desc';
type Filter  = 'ALL' | 'FILM' | 'SERIE';

const COLUMNS: { label: string; key: SortKey | null }[] = [
  { label: 'Titre',        key: 'title'    },
  { label: 'Réalisateur',  key: 'director' },
  { label: 'Type',         key: 'type'     },
  { label: 'Sortie',       key: 'date'     },
  { label: 'Vu en',        key: 'dateSeen' },
  { label: 'Note',         key: 'rating'   },
  { label: '',             key: null       },
];

const TYPE_STYLES: Record<string, { label: string; color: string; bg: string; border: string }> = {
  FILM:  { label: 'Film',  color: '#F472B6', bg: 'rgba(244,114,182,0.1)', border: 'rgba(244,114,182,0.25)' },
  SERIE: { label: 'Série', color: '#22D3EE', bg: 'rgba(34,211,238,0.1)',  border: 'rgba(34,211,238,0.25)'  },
};

function TypeBadge({ type }: { type: string }) {
  const s = TYPE_STYLES[type] ?? TYPE_STYLES.FILM;
  return (
    <span style={{
      display: 'inline-block', padding: '2px 9px', borderRadius: 6, fontSize: 11, fontWeight: 600,
      color: s.color, background: s.bg, border: `1px solid ${s.border}`, whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  );
}

function Stars({ rating }: { rating: number | null }) {
  if (!rating) return <span style={{ color: 'rgba(255,255,255,0.18)', fontSize: 13 }}>—</span>;
  return (
    <span style={{ letterSpacing: 1, whiteSpace: 'nowrap' }}>
      {[1, 2, 3, 4, 5].map(s => (
        <span key={s} style={{ color: s <= rating ? '#F59E0B' : 'rgba(255,255,255,0.13)', fontSize: 13 }}>★</span>
      ))}
    </span>
  );
}

function formatDateSeen(dateSeen: string) {
  try {
    const [y, m] = dateSeen.split('-');
    return new Date(Number(y), Number(m) - 1).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
  } catch {
    return dateSeen;
  }
}

export default function FilmsClient({ films: initialFilms }: { films: Film[] }) {
  const [modalOpen, setModalOpen]     = useState(false);
  const [films, setFilms]             = useState(initialFilms);
  const [search, setSearch]           = useState('');
  const [filter, setFilter]           = useState<Filter>('ALL');
  const [deletingId, setDeletingId]   = useState<number | null>(null);
  const [editingFilm, setEditingFilm] = useState<Film | null>(null);
  const [sortKey, setSortKey]         = useState<SortKey | null>(null);
  const [sortDir, setSortDir]         = useState<SortDir>('asc');
  const router = useRouter();

  const handleDelete = async (film: Film) => {
    if (!confirm(`Supprimer "${film.title}" ?`)) return;
    setDeletingId(film.id);
    await fetch(`/api/films/${film.id}`, { method: 'DELETE' });
    setFilms(prev => prev.filter(f => f.id !== film.id));
    setDeletingId(null);
    router.refresh();
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const openEdit = (film: Film) => {
    setEditingFilm(film);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingFilm(null);
  };

  const handleSaved = (saved: Film) => {
    if (editingFilm) {
      setFilms(prev => prev.map(f => f.id === saved.id ? { ...f, ...saved } : f));
    } else {
      setFilms(prev => [saved, ...prev]);
    }
  };

  const filtered = films.filter(f => {
    if (filter !== 'ALL' && f.type !== filter) return false;
    const q = search.toLowerCase();
    return f.title.toLowerCase().includes(q) || f.director.toLowerCase().includes(q);
  });

  const sorted = sortKey
    ? [...filtered].sort((a, b) => {
        const av = a[sortKey] ?? '';
        const bv = b[sortKey] ?? '';
        if (av < bv) return sortDir === 'asc' ? -1 : 1;
        if (av > bv) return sortDir === 'asc' ? 1 : -1;
        return 0;
      })
    : filtered;

  const filmCount  = films.filter(f => f.type === 'FILM').length;
  const serieCount = films.filter(f => f.type === 'SERIE').length;

  const avgRating = (() => {
    const rated = films.filter(f => f.rating);
    if (!rated.length) return null;
    return (rated.reduce((s, f) => s + (f.rating ?? 0), 0) / rated.length).toFixed(1);
  })();

  const FILTERS: { value: Filter; label: string }[] = [
    { value: 'ALL',   label: `Tout (${films.length})`      },
    { value: 'FILM',  label: `Films (${filmCount})`        },
    { value: 'SERIE', label: `Séries (${serieCount})`      },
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight mb-1">
              Films &amp; Séries 🎬
            </h1>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
              {filmCount} film{filmCount > 1 ? 's' : ''} · {serieCount} série{serieCount > 1 ? 's' : ''}
              {avgRating && ` · moyenne ${avgRating}/5`}
              {search && filtered.length !== films.length && ` · ${filtered.length} résultat${filtered.length > 1 ? 's' : ''}`}
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm transition-all hover:brightness-110"
            style={{ background: 'linear-gradient(135deg, #DB2777, #F472B6)' }}
          >
            + Ajouter
          </button>
        </div>
      </div>

      {/* Search + filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Rechercher par titre ou réalisateur…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full sm:w-80 px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/30 outline-none transition-all"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
          onFocus={e => (e.currentTarget.style.borderColor = 'rgba(244,114,182,0.4)')}
          onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
        />
        <div style={{ display: 'flex', gap: 6 }}>
          {FILTERS.map(f => {
            const active = filter === f.value;
            return (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                style={{
                  padding: '8px 14px', borderRadius: 10, fontSize: 12, fontWeight: 600,
                  cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap',
                  background: active ? 'rgba(244,114,182,0.12)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${active ? 'rgba(244,114,182,0.35)' : 'rgba(255,255,255,0.08)'}`,
                  color: active ? '#F472B6' : 'rgba(255,255,255,0.4)',
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      {films.length === 0 ? (
        <div
          className="rounded-2xl p-16 text-center"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎬</div>
          <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 20 }}>
            Aucun film ou série enregistré — ajoute ton premier !
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm"
            style={{ background: 'linear-gradient(135deg, #DB2777, #F472B6)' }}
          >
            + Ajouter
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14, padding: '40px 0', textAlign: 'center' }}>
          {search ? <>Aucun résultat pour &ldquo;{search}&rdquo;</> : 'Aucun résultat'}
        </p>
      ) : (
        <div
          className="rounded-2xl overflow-hidden"
          style={{ border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                {COLUMNS.map(col => (
                  <th
                    key={col.label}
                    className="px-4 py-3 text-left font-semibold uppercase tracking-wider"
                    style={{
                      fontSize: 11,
                      color: col.key && sortKey === col.key ? 'rgba(244,114,182,0.9)' : 'rgba(255,255,255,0.28)',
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
              {sorted.map((film, i) => (
                <tr
                  key={film.id}
                  className="group transition-colors"
                  style={{
                    background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                    borderTop: i > 0 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(244,114,182,0.06)')}
                  onMouseLeave={e => (e.currentTarget.style.background = i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)')}
                >
                  <td className="px-4 py-3 font-medium text-white" style={{ maxWidth: 300 }}>
                    {film.title}
                  </td>
                  <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}>
                    {film.director}
                  </td>
                  <td className="px-4 py-3">
                    <TypeBadge type={film.type} />
                  </td>
                  <td className="px-4 py-3 font-mono" style={{ color: 'rgba(255,255,255,0.35)', fontSize: 12, whiteSpace: 'nowrap' }}>
                    {film.date || '—'}
                  </td>
                  <td className="px-4 py-3" style={{ color: '#f472b6', whiteSpace: 'nowrap', fontSize: 12 }}>
                    {formatDateSeen(film.dateSeen)}
                  </td>
                  <td className="px-4 py-3">
                    <Stars rating={film.rating} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(film)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{
                          background: 'rgba(244,114,182,0.1)', border: '1px solid rgba(244,114,182,0.25)',
                          color: '#f472b6', borderRadius: 6, padding: '2px 10px', fontSize: 11,
                          cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap',
                        }}
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => handleDelete(film)}
                        disabled={deletingId === film.id}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{
                          background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                          color: '#f87171', borderRadius: 6, padding: '2px 10px', fontSize: 11,
                          cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap',
                        }}
                      >
                        {deletingId === film.id ? '…' : 'Supprimer'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FilmFormModal
        isOpen={modalOpen}
        onClose={closeModal}
        editFilm={editingFilm}
        onSaved={handleSaved}
      />
    </div>
  );
}
