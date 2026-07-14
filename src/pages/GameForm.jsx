import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import StarRating from '../components/StarRating';
import { Gamepad2, ArrowLeft, Save, Upload, Loader2 } from 'lucide-react';

const GENRES = [
  'Action', 'Adventure', 'RPG', 'Strategy', 'Shooter', 
  'Sports', 'Racing', 'Fighting', 'Puzzle', 'Platformer', 
  'Simulation', 'Survival', 'Horror', 'Others'
];

const PLATFORMS = [
  'PC', 'PlayStation 5', 'PlayStation 4', 'Xbox Series X/S', 
  'Xbox One', 'Nintendo Switch', 'Mobile', 'Retro', 'Others'
];

const STATUSES = ['Backlog', 'Playing', 'Completed', 'Wishlist'];

function GameForm({ session, gameId = null, onNavigate, showToast }) {
  const isEditMode = gameId !== null;
  const fileInputRef = useRef(null);

  // Loading states
  const [loadingGame, setLoadingGame] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('Action');
  const [platform, setPlatform] = useState('PC');
  const [status, setStatus] = useState('Backlog');
  const [rating, setRating] = useState(3);
  const [notes, setNotes] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);

  // Fetch game if in edit mode
  useEffect(() => {
    if (isEditMode && session) {
      const fetchGameDetails = async () => {
        try {
          setLoadingGame(true);
          const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/game-service?id=${gameId}`;
          
          const response = await fetch(functionUrl, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
              'Authorization': `Bearer ${session.access_token}`
            }
          });

          if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || `HTTP error! status: ${response.status}`);
          }

          const data = await response.json();
          if (data) {
            setTitle(data.title);
            setGenre(data.genre || 'Action');
            setPlatform(data.platform || 'PC');
            setStatus(data.status || 'Backlog');
            setRating(data.rating || 3);
            setNotes(data.notes || '');
            setCoverUrl(data.cover_url || '');
            if (data.cover_url) {
              setCoverPreview(data.cover_url);
            }
          }
        } catch (err) {
          console.error('Failed to load game details:', err);
          showToast('Gagal memuat detail game untuk diedit: ' + err.message, 'error');
          onNavigate('dashboard');
        } finally {
          setLoadingGame(false);
        }
      };
      fetchGameDetails();
    }
  }, [gameId, isEditMode, session]);

  // Handle cover image selection
  const handleCoverChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const fileExt = file.name.split('.').pop().toLowerCase();
      if (!['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(fileExt)) {
        showToast('Tipe file tidak didukung! Harus berupa gambar (JPG, PNG, WebP).', 'error');
        return;
      }
      // Limit to 5MB
      if (file.size > 5 * 1024 * 1024) {
        showToast('Ukuran cover terlalu besar! Maksimal 5MB.', 'error');
        return;
      }
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  // Helper to extract file path from public URL to delete the old cover
  const getStoragePathFromUrl = (url) => {
    if (!url) return null;
    try {
      const parts = url.split('/game-covers/');
      if (parts.length > 1) {
        return parts[1]; // returns "userId/filename"
      }
    } catch (e) {
      console.error('Failed to parse cover URL path:', e);
    }
    return null;
  };

  // Submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Judul Game wajib diisi!', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const userId = session.user.id;
      let finalCoverUrl = coverUrl;

      // 1. Upload cover if a new file is chosen
      if (coverFile) {
        const fileExt = coverFile.name.split('.').pop();
        const fileName = `${userId}/cover_${Date.now()}.${fileExt}`;
        
        // Upload via Supabase Client (authenticated user automatically verified by storage RLS)
        const { error: uploadError } = await supabase.storage
          .from('game-covers')
          .upload(fileName, coverFile, { cacheControl: '3600', upsert: true });

        if (uploadError) throw uploadError;

        // Get public url
        const { data: { publicUrl } } = supabase.storage
          .from('game-covers')
          .getPublicUrl(fileName);

        finalCoverUrl = publicUrl;

        // 2. Delete old cover file if it exists in storage (cleanup)
        if (coverUrl) {
          const oldPath = getStoragePathFromUrl(coverUrl);
          if (oldPath) {
            supabase.storage
              .from('game-covers')
              .remove([oldPath])
              .then(({ error }) => {
                if (error) console.error('Failed to clean up old cover:', error);
              });
          }
        }
      }

      const gamePayload = {
        title: title.trim(),
        genre,
        platform,
        status,
        rating,
        notes: notes.trim(),
        cover_url: finalCoverUrl
      };

      // 3. Call Edge Function API for Save / Edit using user session JWT
      const functionUrl = isEditMode 
        ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/game-service?id=${gameId}`
        : `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/game-service`;

      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(functionUrl, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify(gamePayload)
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || `HTTP error! status: ${response.status}`);
      }

      if (isEditMode) {
        showToast('Data game berhasil diperbarui!');
        onNavigate('game-detail', gameId);
      } else {
        showToast('Game baru berhasil ditambahkan ke vault!');
        onNavigate('dashboard');
      }
    } catch (err) {
      console.error('Submit error:', err);
      showToast('Gagal menyimpan data game: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingGame) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh', flexDirection: 'column', gap: '1rem' }}>
        <Loader2 size={36} className="animate-spin text-indigo-500" />
        <p style={{ color: 'var(--text-secondary)' }}>Memuat detail game...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      {/* Back Button */}
      <button 
        onClick={() => isEditMode ? onNavigate('game-detail', gameId) : onNavigate('dashboard')} 
        className="btn btn-secondary"
        style={{ marginBottom: '1.5rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
      >
        <ArrowLeft size={16} />
        Kembali
      </button>

      {/* Main Panel */}
      <div className="glass-panel" style={{ padding: '2.5rem', border: '1px solid var(--panel-border)' }}>
        <h2 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1rem' }}>
          <Gamepad2 size={28} style={{ color: 'var(--primary)' }} />
          {isEditMode ? 'Edit Game' : 'Tambah Game Baru'}
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Top Form Section */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }} className="grid-form-layout">
            
            {/* Left Column: Form Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Title */}
              <div className="form-group">
                <label className="form-label">Judul Game <span style={{ color: 'var(--danger)' }}>*</span></label>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="Masukkan judul game"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={submitting}
                />
              </div>

              {/* Genre & Platform Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Genre</label>
                  <select 
                    className="form-control"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    disabled={submitting}
                    style={{ appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '16px' }}
                  >
                    {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Platform</label>
                  <select 
                    className="form-control"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    disabled={submitting}
                    style={{ appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '16px' }}
                  >
                    {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              {/* Status & Rating Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'center' }}>
                <div className="form-group">
                  <label className="form-label">Status Bermain</label>
                  <select 
                    className="form-control"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    disabled={submitting}
                    style={{ appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '16px' }}
                  >
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Rating</label>
                  <div style={{ padding: '0.65rem 0', display: 'flex', alignItems: 'center' }}>
                    <StarRating rating={rating} onChange={setRating} size={24} />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Cover Upload & Notes */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Cover Upload Box */}
              <div className="form-group">
                <label className="form-label">Cover Game</label>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  
                  {/* Preview Image */}
                  <div style={{
                    width: '120px',
                    height: '160px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(0,0,0,0.3)',
                    border: '1px solid var(--panel-border)',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    {coverPreview ? (
                      <img src={coverPreview} alt="Cover preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <Gamepad2 size={36} style={{ color: 'var(--text-muted)' }} />
                    )}
                  </div>

                  {/* Uploader interaction */}
                  <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <button 
                      type="button" 
                      onClick={() => fileInputRef.current.click()} 
                      className="btn btn-secondary" 
                      style={{ fontSize: '0.85rem', padding: '0.5rem 1rem', display: 'inline-flex', alignSelf: 'flex-start' }}
                      disabled={submitting}
                    >
                      <Upload size={16} />
                      Pilih Cover Gambar
                    </button>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Mendukung format JPG, PNG, WebP (Maks. 5MB)
                    </span>
                    <input 
                      ref={fileInputRef}
                      type="file" 
                      style={{ display: 'none' }} 
                      accept="image/*"
                      onChange={handleCoverChange}
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div className="form-group">
                <label className="form-label">Catatan / Review Singkat</label>
                <textarea 
                  className="form-control" 
                  rows="4" 
                  placeholder="Berikan ulasan Anda mengenai game ini (opsional)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={submitting}
                  style={{ resize: 'vertical', minHeight: '100px' }}
                />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', borderTop: '1px solid var(--panel-border)', paddingTop: '1.5rem', marginTop: '1rem' }}>
            <button 
              type="button" 
              className="btn btn-secondary"
              onClick={() => isEditMode ? onNavigate('game-detail', gameId) : onNavigate('dashboard')}
              disabled={submitting}
            >
              Batal
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Simpan Game
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @media (min-width: 768px) {
          .grid-form-layout {
            grid-template-columns: 1.2fr 1fr;
          }
        }
      `}</style>
    </div>
  );
}

export default GameForm;
