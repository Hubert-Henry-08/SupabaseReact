import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import StarRating from '../components/StarRating';
import { ArrowLeft, Edit, Trash2, Calendar, Gamepad2, Info, Loader2 } from 'lucide-react';

function GameDetail({ session, gameId, onNavigate, showToast }) {
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchGame = async () => {
      try {
        setLoading(true);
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
        setGame(data);
      } catch (err) {
        console.error('Error fetching game:', err);
        showToast('Gagal memuat detail game: ' + err.message, 'error');
        onNavigate('dashboard');
      } finally {
        setLoading(false);
      }
    };

    if (gameId && session) {
      fetchGame();
    }
  }, [gameId, session]);

  // Helper to extract file path from public URL for deletion
  const getStoragePathFromUrl = (url) => {
    if (!url) return null;
    try {
      const parts = url.split('/game-covers/');
      if (parts.length > 1) {
        return parts[1];
      }
    } catch (e) {
      console.error('Failed to parse cover URL path:', e);
    }
    return null;
  };

  const handleDelete = async () => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus "${game.title}" dari vault Anda? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    try {
      setDeleting(true);
      
      // 1. Delete from database via Edge Function
      const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/game-service?id=${gameId}`;
      const response = await fetch(functionUrl, {
        method: 'DELETE',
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

      // 2. Delete cover file from Storage (if exists)
      if (game.cover_url) {
        const coverPath = getStoragePathFromUrl(game.cover_url);
        if (coverPath) {
          // Deleting via Supabase Client (which has active session authenticated)
          const { error: storageError } = await supabase.storage
            .from('game-covers')
            .remove([coverPath]);
            
          if (storageError) {
            console.error('Failed to clean up cover from storage:', storageError);
          }
        }
      }

      showToast(`Game "${game.title}" berhasil dihapus.`);
      onNavigate('dashboard');
    } catch (err) {
      console.error('Failed to delete game:', err);
      showToast('Gagal menghapus game: ' + err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  // Helper for status badge color styling
  const getStatusStyle = (status) => {
    switch (status) {
      case 'Completed':
        return { backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#a7f3d0', borderColor: 'var(--success)' };
      case 'Playing':
        return { backgroundColor: 'rgba(6, 182, 212, 0.15)', color: '#cffafe', borderColor: 'var(--secondary)' };
      case 'Backlog':
        return { backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#fef3c7', borderColor: 'var(--warning)' };
      case 'Wishlist':
        return { backgroundColor: 'rgba(236, 72, 153, 0.15)', color: '#fbcfe8', borderColor: 'var(--accent)' };
      default:
        return { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', borderColor: 'var(--panel-border)' };
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh', flexDirection: 'column', gap: '1rem' }}>
        <Loader2 size={36} className="animate-spin text-indigo-500" />
        <p style={{ color: 'var(--text-secondary)' }}>Memuat detail game...</p>
      </div>
    );
  }

  if (!game) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3 style={{ color: 'var(--danger)', fontSize: '1.5rem', marginBottom: '1rem' }}>Game Tidak Ditemukan!</h3>
        <button onClick={() => onNavigate('dashboard')} className="btn btn-secondary">
          <ArrowLeft size={16} /> Kembali ke Dashboard
        </button>
      </div>
    );
  }

  const statusStyle = getStatusStyle(game.status);

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      {/* Back to Dashboard Button */}
      <button 
        onClick={() => onNavigate('dashboard')} 
        className="btn btn-secondary"
        style={{ marginBottom: '1.5rem', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
        disabled={deleting}
      >
        <ArrowLeft size={16} />
        Kembali
      </button>

      {/* Main card panel */}
      <div className="glass-panel" style={{ padding: '2.5rem', border: '1px solid var(--panel-border)', overflow: 'hidden' }}>
        <div className="detail-layout" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2.5rem' }}>
          
          {/* Left Column: Poster Image */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{
              width: '100%',
              maxWidth: '280px',
              aspectRatio: '3/4',
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'rgba(0,0,0,0.3)',
              border: '2px solid var(--panel-border)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-lg), 0 0 20px rgba(0,0,0,0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {game.cover_url ? (
                <img 
                  src={game.cover_url} 
                  alt={game.title} 
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                />
              ) : (
                <Gamepad2 size={64} style={{ color: 'var(--text-muted)' }} />
              )}
            </div>
          </div>

          {/* Right Column: Game Info details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Title & Platforms */}
              <div>
                <h1 style={{ fontSize: '2.2rem', fontWeight: '800', lineHeight: '1.2', marginBottom: '0.5rem', wordBreak: 'break-word' }}>
                  {game.title}
                </h1>
                
                {/* Meta details */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', marginTop: '0.75rem' }}>
                  <span style={{
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    color: 'var(--secondary)',
                    backgroundColor: 'rgba(6, 182, 212, 0.1)',
                    border: '1px solid rgba(6, 182, 212, 0.3)',
                    padding: '0.25rem 0.75rem',
                    borderRadius: 'var(--radius-sm)'
                  }}>
                    {game.platform || 'N/A'}
                  </span>
                  
                  <span style={{
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    color: 'var(--primary-hover)',
                    backgroundColor: 'rgba(139, 92, 246, 0.1)',
                    border: '1px solid rgba(139, 92, 246, 0.3)',
                    padding: '0.25rem 0.75rem',
                    borderRadius: 'var(--radius-sm)'
                  }}>
                    {game.genre || 'N/A'}
                  </span>

                  <span style={{
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    padding: '0.25rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid',
                    ...statusStyle
                  }}>
                    {game.status}
                  </span>
                </div>
              </div>

              {/* Rating */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderTop: '1px solid var(--panel-border)', borderBottom: '1px solid var(--panel-border)', padding: '0.75rem 0' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Rating Anda:</span>
                <StarRating rating={game.rating} size={22} />
              </div>

              {/* Notes */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Info size={16} style={{ color: 'var(--secondary)' }} />
                  Review / Catatan Pribadi
                </h3>
                <div style={{
                  backgroundColor: 'rgba(0,0,0,0.2)',
                  border: '1px solid rgba(255,255,255,0.03)',
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  color: game.notes ? 'var(--text-primary)' : 'var(--text-muted)',
                  fontSize: '0.95rem',
                  whiteSpace: 'pre-wrap',
                  minHeight: '100px',
                  lineHeight: '1.6'
                }}>
                  {game.notes || 'Belum ada catatan atau review untuk game ini.'}
                </div>
              </div>

              {/* Date Created */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <Calendar size={14} />
                <span>Ditambahkan pada: {new Date(game.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              </div>
            </div>

            {/* Action Buttons panel */}
            <div style={{ display: 'flex', gap: '1rem', borderTop: '1px solid var(--panel-border)', paddingTop: '1.5rem', marginTop: '1rem' }}>
              <button 
                onClick={handleDelete}
                className="btn btn-danger"
                style={{ flexGrow: 1, padding: '0.65rem' }}
                disabled={deleting}
              >
                <Trash2 size={16} />
                Hapus Game
              </button>
              
              <button 
                onClick={() => onNavigate('game-form', gameId)}
                className="btn btn-primary"
                style={{ flexGrow: 1, padding: '0.65rem' }}
                disabled={deleting}
              >
                <Edit size={16} />
                Edit Game
              </button>
            </div>

          </div>
        </div>
      </div>

      <style>{`
        @media (min-width: 768px) {
          .detail-layout {
            grid-template-columns: 280px 1fr;
          }
        }
      `}</style>
    </div>
  );
}

export default GameDetail;
