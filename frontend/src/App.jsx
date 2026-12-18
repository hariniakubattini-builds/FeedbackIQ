import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import ActionTracking from './pages/actions/ActionTracking';
import ForgotPassword from './pages/authentication/ForgotPassword';
import Login from './pages/authentication/Login';
import Signup from './pages/authentication/Signup';
import Dashboard from './pages/dashboard/Dashboard';
import HistoricalComparison from './pages/historical/HistoricalComparison';
import IssueRanking from './pages/issues/IssueRanking';
import AIInsights from './pages/memory/AIInsights';
import SentimentAnalysis from './pages/sentiment/SentimentAnalysis';
import Settings from './pages/settings/Settings';
import TrendAnalysis from './pages/trends/TrendAnalysis';
import UploadFeedback from './pages/upload/UploadFeedback';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/upload" element={<UploadFeedback />} />
            <Route path="/sentiment" element={<SentimentAnalysis />} />
            <Route path="/issues" element={<IssueRanking />} />
            <Route path="/historical" element={<HistoricalComparison />} />
            <Route path="/trends" element={<TrendAnalysis />} />
            <Route path="/actions" element={<ActionTracking />} />
            <Route path="/insights" element={<AIInsights />} />
            <Route path="/settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
