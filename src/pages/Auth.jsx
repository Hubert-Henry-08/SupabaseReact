import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Gamepad2, Mail, Lock, User, Upload, Eye, EyeOff, Loader2 } from 'lucide-react';

function Auth({ showToast }) {
  const { login, register } = useAuth();
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Fields state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const fileInputRef = useRef(null);

  // Toggle view handler
  const handleToggleMode = () => {
    setIsRegistering(!isRegistering);
    setEmail('');
    setPassword('');
    setUsername('');
    setAvatarFile(null);
    setAvatarPreview(null);
  };

  // Avatar file input handler
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const fileExt = file.name.split('.').pop().toLowerCase();
      if (!['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(fileExt)) {
        showToast('Tipe file gambar tidak didukung! Hanya JPG/PNG/WebP.', 'error');
        return;
      }
      // Validate size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        showToast('Ukuran avatar terlalu besar! Maksimal 2MB.', 'error');
        return;
      }
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  // Trigger file dialog
  const handleAvatarClick = () => {
    fileInputRef.current.click();
  };

  // Form submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Email dan Password wajib diisi!', 'error');
      return;
    }
    if (password.length < 6) {
      showToast('Password minimal harus 6 karakter!', 'error');
      return;
    }
    if (isRegistering && !username) {
      showToast('Username wajib diisi!', 'error');
      return;
    }

    try {
      setLoading(true);
      if (isRegistering) {
        await register(email, password, username, avatarFile);
        showToast('Registrasi berhasil! Selamat bergabung di GameVault.');
      } else {
        await login(email, password);
        showToast('Login sukses! Selamat datang kembali.');
      }
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Terjadi kesalahan sistem.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '80vh',
      padding: '1rem'
    }}>
      <div className="glass-panel" style={{
        maxWidth: '450px',
        width: '100%',
        padding: '2.5rem',
        border: '1px solid var(--panel-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '2rem'
      }}>
        
        {/* Brand Header */}
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
            <Gamepad2 size={36} style={{ color: 'var(--primary)', filter: 'drop-shadow(0 0 6px var(--primary-glow))' }} />
            <h1 style={{
              fontSize: '2.2rem',
              fontWeight: '800',
              fontFamily: 'var(--font-main)',
              background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em'
            }}>
              GameVault
            </h1>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {isRegistering ? 'Daftar untuk mulai mengelola koleksi game Anda' : 'Masuk untuk mengakses vault game pribadi Anda'}
          </p>
        </div>

        {/* Form Fields */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          {/* Avatar Upload (Only for Registering) */}
          {isRegistering && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <div 
                onClick={handleAvatarClick}
                style={{
                  width: '90px',
                  height: '90px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(0,0,0,0.3)',
                  border: avatarPreview ? '3px solid var(--primary)' : '2px dashed var(--panel-border)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  position: 'relative',
                  boxShadow: avatarPreview ? 'var(--glow-primary)' : 'none',
                  transition: 'all var(--transition-normal)'
                }}
              >
                {avatarPreview ? (
                  <img 
                    src={avatarPreview} 
                    alt="Avatar preview" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'var(--text-muted)' }}>
                    <Upload size={24} />
                    <span style={{ fontSize: '0.65rem', marginTop: '4px' }}>Upload</span>
                  </div>
                )}
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Avatar Profil (Opsional)
              </span>
              <input 
                ref={fileInputRef}
                type="file" 
                style={{ display: 'none' }} 
                accept="image/*"
                onChange={handleAvatarChange}
              />
            </div>
          )}

          {/* Username Field (Only for Registering) */}
          {isRegistering && (
            <div className="form-group">
              <label className="form-label">Username</label>
              <div style={{ position: 'relative' }}>
                <User size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text"
                  placeholder="Masukkan username gaming Anda"
                  className="form-control"
                  style={{ width: '100%', paddingLeft: '2.5rem' }}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Email Field */}
          <div className="form-group">
            <label className="form-label">Email</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type="email"
                placeholder="nama@email.com"
                className="form-control"
                style={{ width: '100%', paddingLeft: '2.5rem' }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 6 karakter"
                className="form-control"
                style={{ width: '100%', paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={loading}
            style={{ width: '100%', height: '48px', marginTop: '0.5rem' }}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Memproses...
              </>
            ) : (
              isRegistering ? 'Daftar Sekarang' : 'Masuk ke Vault'
            )}
          </button>
        </form>

        {/* Footer Toggle */}
        <div style={{ textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          {isRegistering ? (
            <span>
              Sudah punya akun?{' '}
              <button 
                onClick={handleToggleMode}
                style={{ background: 'none', border: 'none', color: 'var(--primary-hover)', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Login di sini
              </button>
            </span>
          ) : (
            <span>
              Belum punya akun?{' '}
              <button 
                onClick={handleToggleMode}
                style={{ background: 'none', border: 'none', color: 'var(--primary-hover)', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Daftar sekarang
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default Auth;
