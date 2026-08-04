import { ReactNode, useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { PopupProvider } from './components/ui/PopupSystem';
import { AppLayout } from './components/layout/AppLayout';
import { EventLayout } from './components/layout/EventLayout';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { Offline } from './pages/Offline';
import { Toaster } from 'react-hot-toast';
import { LoadingState } from './components/ui/States';

// Lazy load components with explicit named resolution mapped to defaults
const Landing = lazy(() => import('./pages/Landing').then(m => ({ default: m.Landing })));
const Login = lazy(() => import('./pages/Login').then(m => ({ default: m.Login })));
const Home = lazy(() => import('./pages/Home').then(m => ({ default: m.Home })));
const CalendarView = lazy(() => import('./pages/CalendarView').then(m => ({ default: m.CalendarView })));
const CreateEvent = lazy(() => import('./pages/CreateEvent').then(m => ({ default: m.CreateEvent })));
const MyEvents = lazy(() => import('./pages/MyEvents').then(m => ({ default: m.MyEvents })));
const Profile = lazy(() => import('./pages/Profile').then(m => ({ default: m.Profile })));
const CreateOrganization = lazy(() => import('./pages/CreateOrganization').then(m => ({ default: m.CreateOrganization })));
const OrganizationDetail = lazy(() => import('./pages/OrganizationDetail').then(m => ({ default: m.OrganizationDetail })));

const Dashboard = lazy(() => import('./pages/event/Dashboard').then(m => ({ default: m.Dashboard })));
const Manage = lazy(() => import('./pages/event/Manage').then(m => ({ default: m.Manage })));
const Missions = lazy(() => import('./pages/event/Missions').then(m => ({ default: m.Missions })));
const Wallet = lazy(() => import('./pages/event/Wallet').then(m => ({ default: m.Wallet })));
const Rewards = lazy(() => import('./pages/event/Rewards').then(m => ({ default: m.Rewards })));
const Leaderboard = lazy(() => import('./pages/event/Leaderboard').then(m => ({ default: m.Leaderboard })));
const Badge = lazy(() => import('./pages/event/Badge').then(m => ({ default: m.Badge })));
const News = lazy(() => import('./pages/event/News').then(m => ({ default: m.News })));

const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, persistedUser, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 bg-brand-500 rounded-full animate-ping opacity-20"></div>
          <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo Loader" className="w-16 h-16 animate-pulse drop-shadow-lg" />
        </div>
      </div>
    );
  }
  
  if (!user) {
    if (persistedUser) {
      return <Navigate to="/login" replace />;
    }
    return <Navigate to="/welcome" replace />;
  }
  
  return <>{children}</>;
};

export default function App() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <PopupProvider>
          <Toaster position="top-center" toastOptions={{ duration: 4000, style: { background: '#1e293b', color: '#fff' } }} />
          <PWAInstallPrompt />
          {isOffline && <Offline />}
          <Suspense fallback={<LoadingState />}>
            <Routes>
              <Route path="/welcome" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
                <Route path="/" element={<Home />} />
                <Route path="/calendar" element={<CalendarView />} />
                <Route path="/my-events" element={<MyEvents />} />
                <Route path="/create-event" element={<CreateEvent />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/organizations/create" element={<CreateOrganization />} />
                <Route path="/organizations/:orgId" element={<OrganizationDetail />} />
                
                <Route path="/events/:eventId" element={<EventLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="missions" element={<Missions />} />
                  <Route path="wallet" element={<Wallet />} />
                  <Route path="rewards" element={<Rewards />} />
                  <Route path="leaderboard" element={<Leaderboard />} />
                  <Route path="badge" element={<Badge />} />
                  <Route path="news" element={<News />} />
                </Route>
                <Route path="/events/:eventId/manage" element={<Manage />} />
              </Route>
            </Routes>
          </Suspense>
        </PopupProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
