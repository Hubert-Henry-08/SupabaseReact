import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Gamepad2, LogOut, User } from 'lucide-react';

function Navbar({ onNavigate }) {
  const { profile, logout } = useAuth();

  const handleLogoutClick = async () => {
    if (window.confirm('Apakah Anda yakin ingin logout?')) {
      try {
        await logout();
      } catch (err) {
        console.error('Failed to logout:', err);
      }
    }
  };

  return (
    <header className="glass-panel" style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0.75rem 1.5rem',
      borderRadius: 'var(--radius-md)',
      marginBottom: '2rem',
      border: '1px solid var(--panel-border)'
    }}>
      {/* Brand logo */}
      <div 
        onClick={() => onNavigate('dashboard')} 
        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}
      >
        <Gamepad2 size={28} style={{ color: 'var(--primary)', filter: 'drop-shadow(0 0 6px var(--primary-glow))' }} />
        <span style={{
          fontSize: '1.4rem',
          fontWeight: '800',
          fontFamily: 'var(--font-main)',
          background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.02em'
        }}>
          GameVault
        </span>
      </div>

      {/* User Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        {profile && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {/* Avatar image or placeholder */}
            {profile.avatar_url ? (
              <img 
                src={profile.avatar_url} 
                alt={profile.username || 'User'} 
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid var(--primary)',
                  boxShadow: 'var(--glow-primary)'
                }}
              />
            ) : (
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-tertiary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid var(--panel-border)'
              }}>
                <User size={18} style={{ color: 'var(--text-secondary)' }} />
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                {profile.username || 'User'}
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                Collector
              </span>
            </div>
          </div>
        )}

        {/* Separator line */}
        <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--panel-border)' }}></div>

        {/* Logout Button */}
        <button 
          onClick={handleLogoutClick}
          className="btn btn-secondary" 
          style={{ 
            padding: '0.4rem 0.8rem', 
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            borderRadius: 'var(--radius-sm)'
          }}
          title="Logout akun"
        >
          <LogOut size={14} />
          Logout
        </button>
      </div>
    </header>
  );
}

export default Navbar;
