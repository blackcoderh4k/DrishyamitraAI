import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Gallery from './pages/Gallery';
import People from './pages/People';
import PersonPhotos from './pages/PersonPhotos';

import Layout from './components/Layout';

function PrivateRoute({ children }) {
  const token = localStorage.getItem('token');
  return token ? <Layout>{children}</Layout> : <Navigate to="/login" />;
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-950 text-slate-300 selection:bg-fuchsia-500 selection:text-white font-sans">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={
            <PrivateRoute><Dashboard /></PrivateRoute>
          } />
          <Route path="/gallery" element={
            <PrivateRoute><Gallery /></PrivateRoute>
          } />
          <Route path="/people" element={
            <PrivateRoute><People /></PrivateRoute>
          } />
          <Route path="/people/:personId" element={
            <PrivateRoute><PersonPhotos /></PrivateRoute>
          } />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
