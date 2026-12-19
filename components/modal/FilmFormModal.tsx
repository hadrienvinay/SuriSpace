'use client';

import { useState, useEffect } from 'react';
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

export interface Film {
  id: number;
  title: string;
  director: string;
  date: string;
  dateSeen: string;
  type: string;
  rating: number | null;
  notes: string | null;
  createdAt?: Date;
}

interface FilmFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editFilm?: Film | null;
  onSaved?: (film: Film) => void;
}

const TYPES = [
  { value: 'FILM',  label: 'Film'  },
  { value: 'SERIE', label: 'Série' },
];

const EMPTY = { title: '', director: '', date: '', dateSeen: '', type: 'FILM', rating: 0, notes: '' };

export default function FilmFormModal({ isOpen, onClose, editFilm, onSaved }: FilmFormModalProps) {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (editFilm) {
      setForm({
        title: editFilm.title,
        director: editFilm.director,
        date: editFilm.date,
        dateSeen: editFilm.dateSeen,
        type: editFilm.type ?? 'FILM',
        rating: editFilm.rating ?? 0,
        notes: editFilm.notes ?? '',
      });
    } else {
      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      setForm({ ...EMPTY, dateSeen: currentMonth });
    }
  }, [editFilm, isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!isOpen) return null;

  const isEdit = !!editFilm;
  const isSerie = form.type === 'SERIE';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(isEdit ? `/api/films/${editFilm.id}` : '/api/films', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, rating: form.rating || null }),
      });
      if (res.ok) {
        const data = await res.json();
        onSaved?.(data.film);
        if (!isEdit) setForm(EMPTY);
        router.refresh();
        onClose();
      } else {
        const data = await res.json();
        alert(data.error ?? 'Erreur');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center"
      style={{ background: 'rgba(0,0,8,0.88)', backdropFilter: 'blur(10px)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full mx-4 rounded-2xl flex flex-col"
        style={{
          maxWidth: 520,
          background: 'rgba(8,12,28,0.97)',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 30px 90px rgba(0,0,0,0.7)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 24px', borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#F472B6', boxShadow: '0 0 8px #F472B6' }} />
            <span style={{ color: '#fff', fontFamily: 'monospace', fontSize: 14, letterSpacing: '0.05em' }}>
              {isEdit ? 'Modifier' : 'Ajouter un film / série'}
            </span>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', fontSize: 22, lineHeight: 1, padding: '0 4px' }}
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Type toggle */}
          <div>
            <label style={LABEL_STYLE}>Type</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {TYPES.map(t => {
                const active = form.type === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setForm(p => ({ ...p, type: t.value }))}
                    style={{
                      flex: 1, padding: '9px 0', borderRadius: 10, fontSize: 13, fontWeight: 600,
                      cursor: 'pointer', transition: 'all 0.15s',
                      background: active ? 'rgba(244,114,182,0.14)' : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${active ? 'rgba(244,114,182,0.4)' : 'rgba(255,255,255,0.08)'}`,
                      color: active ? '#F472B6' : 'rgba(255,255,255,0.4)',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label style={LABEL_STYLE}>Titre *</label>
              <input
                type="text"
                required
                placeholder={isSerie ? 'Ex : Breaking Bad' : 'Ex : Blade Runner'}
                value={form.title}
                onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                style={FIELD_STYLE}
              />
            </div>
            <div>
              <label style={LABEL_STYLE}>{isSerie ? 'Créateur *' : 'Réalisateur *'}</label>
              <input
                type="text"
                required
                placeholder={isSerie ? 'Ex : Vince Gilligan' : 'Ex : Ridley Scott'}
                value={form.director}
                onChange={e => setForm(p => ({ ...p, director: e.target.value }))}
                style={FIELD_STYLE}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label style={LABEL_STYLE}>Année de sortie *</label>
              <input
                type="text"
                required
                placeholder="Ex : 1982"
                value={form.date}
                onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                style={FIELD_STYLE}
              />
            </div>
            <div>
              <label style={LABEL_STYLE}>Date de visionnage *</label>
              <input
                type="month"
                required
                value={form.dateSeen}
                onChange={e => setForm(p => ({ ...p, dateSeen: e.target.value }))}
                style={{ ...FIELD_STYLE, colorScheme: 'dark' }}
              />
            </div>
          </div>

          {/* Star rating */}
          <div>
            <label style={LABEL_STYLE}>Note</label>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setForm(p => ({ ...p, rating: p.rating === star ? 0 : star }))}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: 24, lineHeight: 1, padding: 0,
                    color: star <= form.rating ? '#F59E0B' : 'rgba(255,255,255,0.2)',
                    transition: 'color 0.15s',
                  }}
                >
                  ★
                </button>
              ))}
              {form.rating > 0 && (
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)', alignSelf: 'center', marginLeft: 4 }}>
                  {form.rating}/5
                </span>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label style={LABEL_STYLE}>Notes / Avis <span style={{ textTransform: 'none', opacity: 0.5 }}>(optionnel)</span></label>
            <textarea
              rows={3}
              placeholder="Quelques mots…"
              value={form.notes}
              onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
              style={{ ...FIELD_STYLE, resize: 'vertical' }}
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '11px 0', borderRadius: 10, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              background: 'linear-gradient(135deg, #DB2777, #F472B6)',
              color: '#fff', fontWeight: 700, fontSize: 14, letterSpacing: '0.03em',
              opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s',
            }}
          >
            {loading
              ? (isEdit ? 'Enregistrement…' : 'Ajout en cours…')
              : (isEdit ? '✓ Enregistrer les modifications' : `+ Ajouter ${isSerie ? 'la série' : 'le film'}`)}
          </button>
        </form>
      </div>
    </div>
  );
}
