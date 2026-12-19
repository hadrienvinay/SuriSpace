'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

const FIELD_STYLE = {
  width: '100%',
  padding: '10px 14px',
  borderRadius: 10,
  border: '1px solid rgba(255,255,255,0.1)',
  background: 'rgba(255,255,255,0.05)',
  color: '#fff',
  fontSize: 14,
  outline: 'none',
};

const LABEL_STYLE = {
  display: 'block',
  fontSize: 12,
  color: 'rgba(255,255,255,0.45)',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.1em',
  marginBottom: 6,
};

export interface Place {
  id: number;
  name: string;
  country: string;
  countryCode: string | null;
  type: string;
  lat: number;
  lng: number;
  year: number | null;
  notes: string | null;
  favorite: boolean;
  createdAt?: Date;
}

export const PLACE_TYPES = [
  { value: 'PAYS',    label: 'Pays',    color: '#60A5FA' },
  { value: 'VILLE',   label: 'Ville',   color: '#34D399' },
  { value: 'LIEU',    label: 'Lieu',    color: '#FBBF24' },
  { value: 'NATURE',  label: 'Nature',  color: '#6EE7B7' },
  { value: 'ILE',     label: 'Île',     color: '#22D3EE' },
  { value: 'MONTAGNE',label: 'Montagne',color: '#A78BFA' },
];

export const typeColor = (t: string) =>
  PLACE_TYPES.find(p => p.value === t)?.color ?? '#94A3B8';

interface GeoResult {
  id: string;
  name: string;
  country: string;
  countryCode: string | null;
  fullName: string;
  lat: number;
  lng: number;
  type: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editPlace?: Place | null;
  onSaved?: (place: Place) => void;
}

const EMPTY = {
  name: '', country: '', countryCode: '', type: 'VILLE',
  lat: '', lng: '', year: '', notes: '', favorite: false,
};

export default function PlaceFormModal({ isOpen, onClose, editPlace, onSaved }: Props) {
  const [form, setForm]         = useState(EMPTY);
  const [loading, setLoading]   = useState(false);
  const [search, setSearch]     = useState('');
  const [results, setResults]   = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError]       = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!isOpen) return;
    if (editPlace) {
      setForm({
        name: editPlace.name,
        country: editPlace.country,
        countryCode: editPlace.countryCode ?? '',
        type: editPlace.type,
        lat: String(editPlace.lat),
        lng: String(editPlace.lng),
        year: editPlace.year ? String(editPlace.year) : '',
        notes: editPlace.notes ?? '',
        favorite: editPlace.favorite,
      });
    } else {
      setForm(EMPTY);
    }
    setSearch('');
    setResults([]);
    setError('');
  }, [editPlace, isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Recherche géocodée (debounce 400ms)
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (search.trim().length < 2) { setResults([]); return; }

    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/places/geocode?q=${encodeURIComponent(search)}`);
        const data = await res.json();
        setResults(data.results ?? []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 400);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search]);

  const pickResult = (r: GeoResult) => {
    setForm(prev => ({
      ...prev,
      name: r.name,
      country: r.country,
      countryCode: r.countryCode ?? '',
      type: r.type,
      lat: String(r.lat.toFixed(5)),
      lng: String(r.lng.toFixed(5)),
    }));
    setSearch('');
    setResults([]);
  };

  if (!isOpen) return null;

  const isEdit = !!editPlace;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) { setError('Le nom est requis'); return; }
    if (form.lat === '' || form.lng === '') { setError('Les coordonnées sont requises — utilise la recherche'); return; }

    setLoading(true);
    try {
      const res = await fetch(isEdit ? `/api/places/${editPlace!.id}` : '/api/places', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          country: form.country.trim(),
          countryCode: form.countryCode.trim().toUpperCase() || null,
          type: form.type,
          lat: Number(form.lat),
          lng: Number(form.lng),
          year: form.year ? Number(form.year) : null,
          notes: form.notes.trim() || null,
          favorite: form.favorite,
        }),
      });

      const data = await res.json();
      if (!res.ok) { setError(data.error ?? 'Erreur'); return; }

      onSaved?.(data.place);
      onClose();
      router.refresh();
    } catch {
      setError('Erreur réseau');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,8,0.88)', backdropFilter: 'blur(10px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl p-6 max-h-[90vh] overflow-y-auto"
        style={{ background: 'rgba(8,12,28,0.97)', border: '1px solid rgba(255,255,255,0.1)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2
            className="text-xl font-extrabold"
            style={{
              background: 'linear-gradient(135deg, #60A5FA, #A78BFA)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {isEdit ? 'Modifier le lieu' : 'Nouvelle destination'}
          </h2>
          <button
            onClick={onClose}
            style={{ color: 'rgba(255,255,255,0.4)', fontSize: 22, lineHeight: 1, cursor: 'pointer' }}
          >
            ×
          </button>
        </div>

        {/* Recherche géocodée */}
        {!isEdit && (
          <div className="mb-5 relative">
            <label style={LABEL_STYLE}>Rechercher un lieu</label>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tokyo, Islande, Machu Picchu…"
              style={FIELD_STYLE}
              onFocus={e => (e.currentTarget.style.borderColor = 'rgba(96,165,250,0.5)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
            />
            {searching && (
              <span style={{ position: 'absolute', right: 14, top: 36, fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>…</span>
            )}
            {results.length > 0 && (
              <ul
                className="absolute z-10 w-full mt-1 rounded-xl overflow-hidden"
                style={{ background: 'rgba(12,16,34,0.99)', border: '1px solid rgba(255,255,255,0.12)' }}
              >
                {results.map(r => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => pickResult(r)}
                      className="w-full text-left px-4 py-2.5 transition-colors"
                      style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(96,165,250,0.12)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <span style={{ fontWeight: 600, color: '#fff' }}>{r.name}</span>
                      <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11, display: 'block' }}>
                        {r.fullName}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={LABEL_STYLE}>Nom *</label>
              <input
                type="text" value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                style={FIELD_STYLE} required
              />
            </div>
            <div>
              <label style={LABEL_STYLE}>Pays</label>
              <input
                type="text" value={form.country}
                onChange={e => setForm({ ...form, country: e.target.value })}
                style={FIELD_STYLE}
              />
            </div>
          </div>

          <div>
            <label style={LABEL_STYLE}>Code pays (ISO)</label>
            <input
              type="text" value={form.countryCode} maxLength={2}
              placeholder="JP, FR, US…"
              onChange={e => setForm({ ...form, countryCode: e.target.value.toUpperCase() })}
              style={{ ...FIELD_STYLE, fontFamily: 'monospace', letterSpacing: '0.1em' }}
            />
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 5 }}>
              Rempli automatiquement par la recherche — colorie le pays sur la carte.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={LABEL_STYLE}>Type</label>
              <select
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value })}
                style={FIELD_STYLE}
              >
                {PLACE_TYPES.map(t => (
                  <option key={t.value} value={t.value} style={{ background: '#0b1020' }}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={LABEL_STYLE}>Année</label>
              <input
                type="number" value={form.year} placeholder="2024"
                min={1900} max={2100}
                onChange={e => setForm({ ...form, year: e.target.value })}
                style={FIELD_STYLE}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label style={LABEL_STYLE}>Latitude *</label>
              <input
                type="number" step="any" value={form.lat}
                onChange={e => setForm({ ...form, lat: e.target.value })}
                style={{ ...FIELD_STYLE, fontFamily: 'monospace', fontSize: 13 }} required
              />
            </div>
            <div>
              <label style={LABEL_STYLE}>Longitude *</label>
              <input
                type="number" step="any" value={form.lng}
                onChange={e => setForm({ ...form, lng: e.target.value })}
                style={{ ...FIELD_STYLE, fontFamily: 'monospace', fontSize: 13 }} required
              />
            </div>
          </div>

          <div>
            <label style={LABEL_STYLE}>Notes</label>
            <textarea
              value={form.notes} rows={3}
              onChange={e => setForm({ ...form, notes: e.target.value })}
              placeholder="Souvenirs, bonnes adresses…"
              style={{ ...FIELD_STYLE, resize: 'vertical' }}
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer" style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>
            <input
              type="checkbox" checked={form.favorite}
              onChange={e => setForm({ ...form, favorite: e.target.checked })}
              style={{ accentColor: '#FBBF24', width: 15, height: 15 }}
            />
            Coup de cœur ★
          </label>

          {error && (
            <p style={{ color: '#f87171', fontSize: 13 }}>{error}</p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              Annuler
            </button>
            <button
              type="submit" disabled={loading}
              className="flex-1 py-2.5 rounded-xl font-semibold text-white text-sm transition-all hover:brightness-110 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #2563EB, #7C3AED)' }}
            >
              {loading ? '…' : isEdit ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
