import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import UploadPage from './pages/UploadPage';
import MatchOutfitPage from './pages/MatchOutfitPage';
import SwipeOutfitsPage from './pages/SwipeOutfitsPage';
import StyleQuizPage from './pages/StyleQuizPage';
import OutfitCalendarPage from './pages/OutfitCalendarPage';
import ResultPage from './pages/ResultPage';
import MyLooksPage from './pages/MyLooksPage';
import SellerDashboardPage from './pages/SellerDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="relative min-h-screen text-stone-900">
          {/* Ambient warm light orbs for classic frosted-glass depth */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
          >
            <div className="absolute -left-24 top-12 h-96 w-96 rounded-full bg-amber-200/30 blur-3xl" />
            <div className="absolute -right-24 top-1/3 h-[28rem] w-[28rem] rounded-full bg-rose-200/20 blur-3xl" />
            <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-stone-300/25 blur-3xl" />
          </div>
          <Navbar />
          <main>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<AuthPage defaultMode="login" />} />
              <Route path="/register" element={<AuthPage defaultMode="register" />} />

              <Route
                path="/upload"
                element={
                  <ProtectedRoute>
                    <UploadPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/match"
                element={
                  <ProtectedRoute>
                    <MatchOutfitPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/swipe"
                element={
                  <ProtectedRoute>
                    <SwipeOutfitsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/quiz"
                element={
                  <ProtectedRoute>
                    <StyleQuizPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/calendar"
                element={
                  <ProtectedRoute>
                    <OutfitCalendarPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/looks"
                element={
                  <ProtectedRoute>
                    <MyLooksPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/looks/:id"
                element={
                  <ProtectedRoute>
                    <ResultPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/seller"
                element={
                  <ProtectedRoute allowedRoles={['seller', 'admin']}>
                    <SellerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <Toaster
            position="bottom-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#1C1917',
                color: '#FAF8F5',
                borderRadius: '9999px',
                fontSize: '13px',
                padding: '10px 16px',
              },
            }}
          />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
