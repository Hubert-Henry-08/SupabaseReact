import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import GameDetail from './pages/GameDetail';
import GameForm from './pages/GameForm';
import Navbar from './components/Navbar';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';

function AppContent() {
  const { session, loading } = useAuth();
  
  // Custom simple router state: 'dashboard' | 'game-detail' | 'game-form'
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedGameId, setSelectedGameId] = useState(null);

  // Toast notifications state
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const handleNavigate = (page, gameId = null) => {
    setCurrentPage(page);
    setSelectedGameId(gameId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Render Full Screen Loading
  if (loading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        gap: '1rem'
      }}>
        <Loader2 size={40} className="animate-spin text-indigo-500" />
        <span style={{ fontSize: '0.95rem', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
          Menghubungkan ke GameVault...
        </span>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '3rem', minHeight: '100vh' }}>
      
      {/* Toast Notification Hub */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            {toast.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : toast.type === 'error' ? (
              <AlertCircle size={18} />
            ) : (
              <Info size={18} />
            )}
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

      {/* Auth Guard */}
      {!session ? (
        <Auth showToast={showToast} />
      ) : (
        <>
          {/* Main App Layout */}
          <Navbar onNavigate={handleNavigate} />
          
          <main>
            {currentPage === 'dashboard' && (
              <Dashboard 
                session={session}
                onNavigate={handleNavigate} 
                showToast={showToast} 
              />
            )}
            
            {currentPage === 'game-detail' && (
              <GameDetail 
                session={session}
                gameId={selectedGameId} 
                onNavigate={handleNavigate} 
                showToast={showToast} 
              />
            )}
            
            {currentPage === 'game-form' && (
              <GameForm 
                session={session}
                gameId={selectedGameId} 
                onNavigate={handleNavigate} 
                showToast={showToast} 
              />
            )}
          </main>
        </>
      )}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
