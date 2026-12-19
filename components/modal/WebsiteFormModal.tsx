"use client";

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

export interface Website {
  id: number;
  name: string;
  url: string;
  category: string;
  description: string | null;
  rating: number | null;
  notes: string | null;
  createdAt?: Date;
}

interface WebsiteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editWebsite?: Website | null;
  onSaved?: (item: Website) => void;
}

export const WEBSITE_CATEGORIES = [
  { value: 'OUTIL',      label: 'Outil'          },
  { value: 'DEV',        label: 'Développement'  },
  { value: 'LECTURE',    label: 'Lecture'        },
  { value: 'ACTUALITE',  label: 'Actualité'      },
  { value: 'FINANCE',    label: 'Finance'        },
  { value: 'APPRENTISSAGE', label: 'Apprentissage' },
  { value: 'DESIGN',     label: 'Design'         },
  { value: 'AUTRE',      label: 'Autre'          },
];;

const EMPTY = { name: '', url: '', category: 'AUTRE', description: '', rating: 0, notes: '' };

export default function WebsiteFormModal({ isOpen, onClose, editWebsite, onSaved }: WebsiteFormModalProps) {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (editWebsite) {
      setForm({
        name: editWebsite.name,
        url: editWebsite.url,
        category: editWebsite.category ?? 'AUTRE',
        description: editWebsite.description ?? '',
        rating: editWebsite.rating ?? 0,
        notes: editWebsite.notes ?? '',
      });
    } else {
      setForm(EMPTY);
    }
  }, [editWebsite, isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!isOpen) return null;

  const isEdit = !!editWebsite;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = form.url.trim();
      const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;

      const res = await fetch(isEdit ? `/api/websites/${editWebsite.id}` : '/api/websites', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, url: normalizedUrl, rating: form.rating || null }),
      });
      if (res.ok) {
        const data = await res.json();
        onSaved?.(data.website);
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
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#38BDF8', boxShadow: '0 0 8px #38BDF8' }} />
            <span style={{ color: '#fff', fontFamily: 'monospace', fontSize: 14, letterSpacing: '0.05em' }}>
              {isEdit ? 'Modifier le site' : 'Ajouter un site'}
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

          <div>
            <label style={LABEL_STYLE}>Nom du site *</label>
            <input
              type="text"
              required
              placeholder="Ex : Hacker News"
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              style={FIELD_STYLE}
            />
          </div>

          <div>
            <label style={LABEL_STYLE}>URL *</label>
            <input
              type="text"
              required
              placeholder="Ex : news.ycombinator.com"
              value={form.url}
              onChange={e => setForm(p => ({ ...p, url: e.target.value }))}
              style={FIELD_STYLE}
            />
          </div>

          <div>
            <label style={LABEL_STYLE}>Catégorie</label>
            <select
              value={form.category}
              onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
              style={{ ...FIELD_STYLE, colorScheme: 'dark', cursor: 'pointer' }}
            >
              {WEBSITE_CATEGORIES.map(c => (
                <option key={c.value} value={c.value} style={{ background: '#0b1020' }}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={LABEL_STYLE}>Description <span style={{ textTransform: 'none', opacity: 0.5 }}>(optionnel)</span></label>
            <input
              type="text"
              placeholder="En une ligne…"
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              style={FIELD_STYLE}
            />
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
            <label style={LABEL_STYLE}>Notes <span style={{ textTransform: 'none', opacity: 0.5 }}>(optionnel)</span></label>
            <textarea
              rows={3}
              placeholder="Pourquoi je garde ça…"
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
              background: 'linear-gradient(135deg, #0284C7, #38BDF8)',
              color: '#fff', fontWeight: 700, fontSize: 14, letterSpacing: '0.03em',
              opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s',
            }}
          >
            {loading
              ? (isEdit ? 'Enregistrement…' : 'Ajout en cours…')
              : (isEdit ? '✓ Enregistrer les modifications' : '+ Ajouter le site')}
          </button>
        </form>
      </div>
    </div>
  );
}
