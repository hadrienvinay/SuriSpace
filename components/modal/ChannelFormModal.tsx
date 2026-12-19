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

export interface Channel {
  id: number;
  name: string;
  url: string;
  category: string;
  description: string | null;
  rating: number | null;
  notes: string | null;
  createdAt?: Date;
}

interface ChannelFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editChannel?: Channel | null;
  onSaved?: (item: Channel) => void;
}

export const CHANNEL_CATEGORIES = [
  { value: 'SCIENCE',   label: 'Science'        },
  { value: 'TECH',      label: 'Tech'           },
  { value: 'HISTOIRE',  label: 'Histoire'       },
  { value: 'MUSIQUE',   label: 'Musique'        },
  { value: 'CUISINE',   label: 'Cuisine'        },
  { value: 'SPORT',     label: 'Sport'          },
  { value: 'ACTUALITE', label: 'Actualité'      },
  { value: 'DIVERTISSEMENT', label: 'Divertissement' },
  { value: 'AUTRE',     label: 'Autre'          },
];;

const EMPTY = { name: '', url: '', category: 'AUTRE', description: '', rating: 0, notes: '' };

export default function ChannelFormModal({ isOpen, onClose, editChannel, onSaved }: ChannelFormModalProps) {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (editChannel) {
      setForm({
        name: editChannel.name,
        url: editChannel.url,
        category: editChannel.category ?? 'AUTRE',
        description: editChannel.description ?? '',
        rating: editChannel.rating ?? 0,
        notes: editChannel.notes ?? '',
      });
    } else {
      setForm(EMPTY);
    }
  }, [editChannel, isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!isOpen) return null;

  const isEdit = !!editChannel;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = form.url.trim();
      const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;

      const res = await fetch(isEdit ? `/api/channels/${editChannel.id}` : '/api/channels', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, url: normalizedUrl, rating: form.rating || null }),
      });
      if (res.ok) {
        const data = await res.json();
        onSaved?.(data.channel);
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
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#F87171', boxShadow: '0 0 8px #F87171' }} />
            <span style={{ color: '#fff', fontFamily: 'monospace', fontSize: 14, letterSpacing: '0.05em' }}>
              {isEdit ? 'Modifier la chaîne' : 'Ajouter une chaîne'}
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
            <label style={LABEL_STYLE}>Nom de la chaîne *</label>
            <input
              type="text"
              required
              placeholder="Ex : Veritasium"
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
              placeholder="Ex : youtube.com/@veritasium"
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
              {CHANNEL_CATEGORIES.map(c => (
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
              background: 'linear-gradient(135deg, #DC2626, #F87171)',
              color: '#fff', fontWeight: 700, fontSize: 14, letterSpacing: '0.03em',
              opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s',
            }}
          >
            {loading
              ? (isEdit ? 'Enregistrement…' : 'Ajout en cours…')
              : (isEdit ? '✓ Enregistrer les modifications' : '+ Ajouter la chaîne')}
          </button>
        </form>
      </div>
    </div>
  );
}
