'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AlbumFormModal, { type Album } from '@/components/modal/AlbumFormModal';

type SortKey = 'title' | 'artist' | 'date' | 'dateHeard' | 'rating' | 'genre';
type SortDir = 'asc' | 'desc';

const COLUMNS: { label: string; key: SortKey | null }[] = [
  { label: 'Titre',    key: 'title'     },
  { label: 'Artiste',  key: 'artist'    },
  { label: 'Genre',    key: 'genre'     },
  { label: 'Sortie',   key: 'date'      },
  { label: 'Écouté en',key: 'dateHeard' },
  { label: 'Note',     key: 'rating'    },
  { label: '',         key: null        },
];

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

function formatDateHeard(dateHeard: string) {
  try {
    const [y, m] = dateHeard.split('-');
    return new Date(Number(y), Number(m) - 1).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
  } catch {
    return dateHeard;
  }
}

export default function MusiqueClient({ albums: initialAlbums }: { albums: Album[] }) {
  const [modalOpen, setModalOpen]       = useState(false);
  const [albums, setAlbums]             = useState(initialAlbums);
  const [search, setSearch]             = useState('');
  const [genreFilter, setGenreFilter]   = useState<string>('ALL');
  const [deletingId, setDeletingId]     = useState<number | null>(null);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [sortKey, setSortKey]           = useState<SortKey | null>(null);
  const [sortDir, setSortDir]           = useState<SortDir>('asc');
  const router = useRouter();

  const handleDelete = async (album: Album) => {
    if (!confirm(`Supprimer "${album.title}" ?`)) return;
    setDeletingId(album.id);
    await fetch(`/api/albums/${album.id}`, { method: 'DELETE' });
    setAlbums(prev => prev.filter(a => a.id !== album.id));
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

  const openEdit = (album: Album) => {
    setEditingAlbum(album);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingAlbum(null);
  };

  const handleSaved = (saved: Album) => {
    if (editingAlbum) {
      setAlbums(prev => prev.map(a => a.id === saved.id ? { ...a, ...saved } : a));
    } else {
      setAlbums(prev => [saved, ...prev]);
    }
  };

  const genres = Array.from(
    new Set(albums.map(a => a.genre).filter((g): g is string => !!g))
  ).sort((a, b) => a.localeCompare(b, 'fr'));

  const filtered = albums.filter(a => {
    if (genreFilter !== 'ALL' && a.genre !== genreFilter) return false;
    const q = search.toLowerCase();
    return a.title.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q);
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

  const artistCount = new Set(albums.map(a => a.artist.toLowerCase())).size;

  const avgRating = (() => {
    const rated = albums.filter(a => a.rating);
    if (!rated.length) return null;
    return (rated.reduce((s, a) => s + (a.rating ?? 0), 0) / rated.length).toFixed(1);
  })();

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
              Ma Musique 🎵
            </h1>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
              {albums.length} album{albums.length > 1 ? 's' : ''} · {artistCount} artiste{artistCount > 1 ? 's' : ''}
              {avgRating && ` · moyenne ${avgRating}/5`}
              {search && filtered.length !== albums.length && ` · ${filtered.length} résultat${filtered.length > 1 ? 's' : ''}`}
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm transition-all hover:brightness-110"
            style={{ background: 'linear-gradient(135deg, #EA580C, #FB923C)' }}
          >
            + Ajouter un album
          </button>
        </div>
      </div>

      {/* Search + genre filter */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Rechercher par titre ou artiste…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full sm:w-80 px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/30 outline-none transition-all"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
          onFocus={e => (e.currentTarget.style.borderColor = 'rgba(251,146,60,0.4)')}
          onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
        />
        {genres.length > 0 && (
          <select
            value={genreFilter}
            onChange={e => setGenreFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: genreFilter === 'ALL' ? 'rgba(255,255,255,0.4)' : '#FB923C',
              colorScheme: 'dark', cursor: 'pointer',
            }}
          >
            <option value="ALL" style={{ background: '#0b1020' }}>Tous les genres</option>
            {genres.map(g => (
              <option key={g} value={g} style={{ background: '#0b1020' }}>{g}</option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      {albums.length === 0 ? (
        <div
          className="rounded-2xl p-16 text-center"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎵</div>
          <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 20 }}>
            Aucun album enregistré — ajoute ton premier album !
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm"
            style={{ background: 'linear-gradient(135deg, #EA580C, #FB923C)' }}
          >
            + Ajouter un album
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
                      color: col.key && sortKey === col.key ? 'rgba(251,146,60,0.9)' : 'rgba(255,255,255,0.28)',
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
              {sorted.map((album, i) => (
                <tr
                  key={album.id}
                  className="group transition-colors"
                  style={{
                    background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                    borderTop: i > 0 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(251,146,60,0.06)')}
                  onMouseLeave={e => (e.currentTarget.style.background = i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)')}
                >
                  <td className="px-4 py-3 font-medium text-white" style={{ maxWidth: 300 }}>
                    {album.title}
                  </td>
                  <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}>
                    {album.artist}
                  </td>
                  <td className="px-4 py-3">
                    {album.genre ? (
                      <span style={{
                        display: 'inline-block', padding: '2px 9px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                        color: '#FB923C', background: 'rgba(251,146,60,0.1)', border: '1px solid rgba(251,146,60,0.25)',
                        whiteSpace: 'nowrap',
                      }}>
                        {album.genre}
                      </span>
                    ) : (
                      <span style={{ color: 'rgba(255,255,255,0.18)', fontSize: 13 }}>—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono" style={{ color: 'rgba(255,255,255,0.35)', fontSize: 12, whiteSpace: 'nowrap' }}>
                    {album.date || '—'}
                  </td>
                  <td className="px-4 py-3" style={{ color: '#fb923c', whiteSpace: 'nowrap', fontSize: 12 }}>
                    {formatDateHeard(album.dateHeard)}
                  </td>
                  <td className="px-4 py-3">
                    <Stars rating={album.rating} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(album)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{
                          background: 'rgba(251,146,60,0.1)', border: '1px solid rgba(251,146,60,0.25)',
                          color: '#fb923c', borderRadius: 6, padding: '2px 10px', fontSize: 11,
                          cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap',
                        }}
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => handleDelete(album)}
                        disabled={deletingId === album.id}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{
                          background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                          color: '#f87171', borderRadius: 6, padding: '2px 10px', fontSize: 11,
                          cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap',
                        }}
                      >
                        {deletingId === album.id ? '…' : 'Supprimer'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AlbumFormModal
        isOpen={modalOpen}
        onClose={closeModal}
        editAlbum={editingAlbum}
        onSaved={handleSaved}
      />
    </div>
  );
}
