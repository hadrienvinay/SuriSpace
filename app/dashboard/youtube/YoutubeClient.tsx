"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ChannelFormModal, { type Channel, CHANNEL_CATEGORIES } from '@/components/modal/ChannelFormModal';

type SortKey = 'name' | 'category' | 'rating';
type SortDir = 'asc' | 'desc';

const COLUMNS: { label: string; key: SortKey | null }[] = [
  { label: 'Chaîne', key: 'name'     },
  { label: 'Catégorie',    key: 'category' },
  { label: 'Description',  key: null       },
  { label: 'Note',         key: 'rating'   },
  { label: '',             key: null       },
];

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CHANNEL_CATEGORIES.map(c => [c.value, c.label])
);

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

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export default function YoutubeClient({ items: initialItems }: { items: Channel[] }) {
  const [modalOpen, setModalOpen]   = useState(false);
  const [items, setItems]           = useState(initialItems);
  const [search, setSearch]         = useState('');
  const [catFilter, setCatFilter]   = useState('ALL');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editing, setEditing]       = useState<Channel | null>(null);
  const [sortKey, setSortKey]       = useState<SortKey | null>(null);
  const [sortDir, setSortDir]       = useState<SortDir>('asc');
  const router = useRouter();

  const handleDelete = async (item: Channel) => {
    if (!confirm(`Supprimer "${item.name}" ?`)) return;
    setDeletingId(item.id);
    await fetch(`/api/channels/${item.id}`, { method: 'DELETE' });
    setItems(prev => prev.filter(i => i.id !== item.id));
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

  const openEdit = (item: Channel) => {
    setEditing(item);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  const handleSaved = (saved: Channel) => {
    if (editing) {
      setItems(prev => prev.map(i => i.id === saved.id ? { ...i, ...saved } : i));
    } else {
      setItems(prev => [saved, ...prev]);
    }
  };

  const usedCategories = CHANNEL_CATEGORIES.filter(c =>
    items.some(i => i.category === c.value)
  );

  const filtered = items.filter(i => {
    if (catFilter !== 'ALL' && i.category !== catFilter) return false;
    const q = search.toLowerCase();
    return i.name.toLowerCase().includes(q)
      || (i.description ?? '').toLowerCase().includes(q)
      || i.url.toLowerCase().includes(q);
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

  const avgRating = (() => {
    const rated = items.filter(i => i.rating);
    if (!rated.length) return null;
    return (rated.reduce((s, i) => s + (i.rating ?? 0), 0) / rated.length).toFixed(1);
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
              Chaînes YouTube 📺
            </h1>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
              {items.length} chaîne{items.length > 1 ? 's' : ''}
              {avgRating && ` · moyenne ${avgRating}/5`}
              {search && filtered.length !== items.length && ` · ${filtered.length} résultat${filtered.length > 1 ? 's' : ''}`}
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm transition-all hover:brightness-110"
            style={{ background: 'linear-gradient(135deg, #DC2626, #F87171)' }}
          >
            + Ajouter une chaîne
          </button>
        </div>
      </div>

      {/* Search + category filter */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Rechercher une chaîne…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full sm:w-80 px-4 py-2.5 rounded-xl text-sm text-white placeholder-white/30 outline-none transition-all"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
          onFocus={e => (e.currentTarget.style.borderColor = 'rgba(248,113,113,0.4)')}
          onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
        />
        {usedCategories.length > 0 && (
          <select
            value={catFilter}
            onChange={e => setCatFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: catFilter === 'ALL' ? 'rgba(255,255,255,0.4)' : '#F87171',
              colorScheme: 'dark', cursor: 'pointer',
            }}
          >
            <option value="ALL" style={{ background: '#0b1020' }}>Toutes les catégories</option>
            {usedCategories.map(c => (
              <option key={c.value} value={c.value} style={{ background: '#0b1020' }}>{c.label}</option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      {items.length === 0 ? (
        <div
          className="rounded-2xl p-16 text-center"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div style={{ fontSize: 48, marginBottom: 16 }}>📺</div>
          <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 20 }}>
            Aucune chaîne enregistrée — ajoute ta première chaîne !
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm"
            style={{ background: 'linear-gradient(135deg, #DC2626, #F87171)' }}
          >
            + Ajouter une chaîne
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
                      color: col.key && sortKey === col.key ? 'rgba(248,113,113,0.9)' : 'rgba(255,255,255,0.28)',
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
              {sorted.map((item, i) => (
                <tr
                  key={item.id}
                  className="group transition-colors"
                  style={{
                    background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                    borderTop: i > 0 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(248,113,113,0.06)')}
                  onMouseLeave={e => (e.currentTarget.style.background = i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)')}
                >
                  <td className="px-4 py-3" style={{ maxWidth: 280 }}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-white transition-colors"
                      style={{ textDecoration: 'none' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#F87171')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#fff')}
                    >
                      {item.name}
                      <span style={{ marginLeft: 6, fontSize: 10, opacity: 0.4 }}>↗</span>
                    </a>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginTop: 2, fontFamily: 'monospace' }}>
                      {hostOf(item.url)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span style={{
                      display: 'inline-block', padding: '2px 9px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                      color: '#F87171', background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.25)',
                      whiteSpace: 'nowrap',
                    }}>
                      {CATEGORY_LABELS[item.category] ?? item.category}
                    </span>
                  </td>
                  <td className="px-4 py-3" style={{ color: 'rgba(255,255,255,0.45)', maxWidth: 320 }}>
                    {item.description || <span style={{ color: 'rgba(255,255,255,0.18)' }}>—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <Stars rating={item.rating} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(item)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{
                          background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.25)',
                          color: '#F87171', borderRadius: 6, padding: '2px 10px', fontSize: 11,
                          cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap',
                        }}
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        disabled={deletingId === item.id}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{
                          background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                          color: '#f87171', borderRadius: 6, padding: '2px 10px', fontSize: 11,
                          cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap',
                        }}
                      >
                        {deletingId === item.id ? '…' : 'Supprimer'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ChannelFormModal
        isOpen={modalOpen}
        onClose={closeModal}
        editChannel={editing}
        onSaved={handleSaved}
      />
    </div>
  );
}
