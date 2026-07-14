import React, { useState, useEffect } from 'react';
import StarRating from '../components/StarRating';
import { 
  Gamepad2, Plus, Search, Filter, 
  Trophy, Flame, Clock, Bookmark, Loader2 
} from 'lucide-react';

const GENRES = [
  'Action', 'Adventure', 'RPG', 'Strategy', 'Shooter', 
  'Sports', 'Racing', 'Fighting', 'Puzzle', 'Platformer', 
  'Simulation', 'Survival', 'Horror', 'Others'
];

const PLATFORMS = [
  'PC', 'PlayStation 5', 'PlayStation 4', 'Xbox Series X/S', 
  'Xbox One', 'Nintendo Switch', 'Mobile', 'Retro', 'Others'
];

function Dashboard({ session, onNavigate, showToast }) {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('');

  // Fetch games from Supabase Edge Function using user session
  const fetchGames = async () => {
    try {
      setLoading(true);
      const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/game-service`;
      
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
      setGames(data || []);
    } catch (err) {
      console.error('Error fetching games:', err);
      showToast('Gagal memuat daftar game: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      fetchGames();
    }
  }, [session]);

  // Compute Statistics
  const totalGames = games.length;
  const statsPlaying = games.filter(g => g.status === 'Playing').length;
  const statsCompleted = games.filter(g => g.status === 'Completed').length;
  const statsBacklog = games.filter(g => g.status === 'Backlog').length;
  const statsWishlist = games.filter(g => g.status === 'Wishlist').length;

  // Filtered games
  const filteredGames = games.filter(game => {
    const matchesSearch = game.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGenre = selectedGenre === '' || game.genre === selectedGenre;
    const matchesPlatform = selectedPlatform === '' || game.platform === selectedPlatform;
    return matchesSearch && matchesGenre && matchesPlatform;
  });

  // Badge colors based on status
  const getStatusBadgeStyle = (status) => {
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
        return {};
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* 1. Statistics Cards Section */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        
        {/* Total Games */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', border: '1px solid var(--panel-border)' }}>
          <div style={{ backgroundColor: 'rgba(139, 92, 246, 0.15)', padding: '0.75rem', borderRadius: 'var(--radius-md)', display: 'flex', color: 'var(--primary)' }}>
            <Gamepad2 size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Total Game</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '800' }}>{totalGames}</div>
          </div>
        </div>

        {/* Playing */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', border: '1px solid var(--panel-border)' }}>
          <div style={{ backgroundColor: 'rgba(6, 182, 212, 0.15)', padding: '0.75rem', borderRadius: 'var(--radius-md)', display: 'flex', color: 'var(--secondary)' }}>
            <Flame size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Playing</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--secondary)' }}>{statsPlaying}</div>
          </div>
        </div>

        {/* Completed */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', border: '1px solid var(--panel-border)' }}>
          <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', padding: '0.75rem', borderRadius: 'var(--radius-md)', display: 'flex', color: 'var(--success)' }}>
            <Trophy size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Completed</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--success)' }}>{statsCompleted}</div>
          </div>
        </div>

        {/* Backlog */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', border: '1px solid var(--panel-border)' }}>
          <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.15)', padding: '0.75rem', borderRadius: 'var(--radius-md)', display: 'flex', color: 'var(--warning)' }}>
            <Clock size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Backlog</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--warning)' }}>{statsBacklog}</div>
          </div>
        </div>

        {/* Wishlist */}
        <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', border: '1px solid var(--panel-border)' }}>
          <div style={{ backgroundColor: 'rgba(236, 72, 153, 0.15)', padding: '0.75rem', borderRadius: 'var(--radius-md)', display: 'flex', color: 'var(--accent)' }}>
            <Bookmark size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Wishlist</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--accent)' }}>{statsWishlist}</div>
          </div>
        </div>
      </section>

      {/* 2. Filters & Actions Header */}
      <section className="glass-panel" style={{ padding: '1.25rem 1.5rem', border: '1px solid var(--panel-border)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          
          {/* Section title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Gamepad2 size={22} style={{ color: 'var(--primary)' }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800' }}>Koleksi Game Vault</h2>
          </div>

          {/* Add Game Button */}
          <button 
            onClick={() => onNavigate('game-form')}
            className="btn btn-primary"
            style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem' }}
          >
            <Plus size={18} />
            Tambah Game
          </button>
        </div>

        {/* Search Input and Filters Dropdown */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }} className="filters-grid-layout">
          {/* Search box */}
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Cari game berdasarkan judul..."
              className="form-control"
              style={{ width: '100%', paddingLeft: '2.5rem' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Filters Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            
            {/* Genre Filter */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Filter size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)', zIndex: 1 }} />
              <select 
                className="form-control"
                style={{ width: '100%', paddingLeft: '2.5rem', appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '16px' }}
                value={selectedGenre}
                onChange={(e) => setSelectedGenre(e.target.value)}
              >
                <option value="">Semua Genre</option>
                {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>

            {/* Platform Filter */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Gamepad2 size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)', zIndex: 1 }} />
              <select 
                className="form-control"
                style={{ width: '100%', paddingLeft: '2.5rem', appearance: 'none', backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '16px' }}
                value={selectedPlatform}
                onChange={(e) => setSelectedPlatform(e.target.value)}
              >
                <option value="">Semua Platform</option>
                {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

          </div>
        </div>
      </section>

      {/* 3. Game Collection Grid Area */}
      <section>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '30vh', flexDirection: 'column', gap: '1rem' }}>
            <Loader2 size={36} className="animate-spin text-indigo-500" />
            <p style={{ color: 'var(--text-secondary)' }}>Memuat koleksi game...</p>
          </div>
        ) : filteredGames.length === 0 ? (
          <div className="glass-panel" style={{ padding: '4rem 2rem', textAlign: 'center', border: '1px solid var(--panel-border)' }}>
            <Gamepad2 size={54} style={{ color: 'var(--text-muted)', margin: '0 auto 1.5rem', opacity: 0.6 }} />
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Vault Kosong</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto' }}>
              {games.length === 0 
                ? 'Anda belum menambahkan game ke koleksi Anda. Klik tombol "Tambah Game" di atas untuk memulai.' 
                : 'Tidak ada game yang cocok dengan pencarian atau filter Anda.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1.5rem' }}>
            {filteredGames.map((game) => {
              const badgeStyle = getStatusBadgeStyle(game.status);
              
              return (
                <div 
                  key={game.id} 
                  onClick={() => onNavigate('game-detail', game.id)}
                  className="glass-panel game-card-hover" 
                  style={{
                    padding: '0.75rem',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                    border: '1px solid var(--panel-border)',
                    height: '100%',
                    position: 'relative'
                  }}
                >
                  {/* Aspect Ratio Container for Cover */}
                  <div style={{
                    width: '100%',
                    aspectRatio: '3/4',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    backgroundColor: 'rgba(0,0,0,0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid rgba(255,255,255,0.03)'
                  }}>
                    {game.cover_url ? (
                      <img 
                        src={game.cover_url} 
                        alt={game.title} 
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        loading="lazy"
                      />
                    ) : (
                      <Gamepad2 size={36} style={{ color: 'var(--text-muted)' }} />
                    )}
                  </div>

                  {/* Game Details Info */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flexGrow: 1, justifyContent: 'space-between' }}>
                    <div>
                      <h3 
                        style={{ 
                          fontSize: '1rem', 
                          fontWeight: '700', 
                          lineHeight: '1.3',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: '2',
                          WebkitBoxOrient: 'vertical',
                          wordBreak: 'break-word',
                          color: 'var(--text-primary)',
                          marginBottom: '2px'
                        }}
                        title={game.title}
                      >
                        {game.title}
                      </h3>
                      
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                        {game.genre} • {game.platform}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto' }}>
                      {/* Rating stars */}
                      <StarRating rating={game.rating} size={14} />

                      {/* Status Badge */}
                      <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: '700',
                          textTransform: 'uppercase',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          border: '1px solid',
                          ...badgeStyle
                        }}>
                          {game.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Styled class hover actions */}
      <style>{`
        .game-card-hover {
          transition: all var(--transition-normal);
        }
        .game-card-hover:hover {
          transform: translateY(-5px);
          border-color: var(--primary) !important;
          box-shadow: var(--shadow-lg), var(--glow-primary) !important;
        }
        @media (min-width: 768px) {
          .filters-grid-layout {
            grid-template-columns: 1.5fr 1fr;
          }
        }
      `}</style>
    </div>
  );
}

export default Dashboard;
