import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Destinos from './pages/Destinos';
import DetalleDestino from './pages/DetalleDestino';
import MisReservas from './pages/MisReservas';
import Verificar2FA from './pages/Verificar2FA';
import Seguridad from './pages/Seguridad';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Destinos />} />
        <Route path="destinos" element={<Destinos />} />
        <Route path="destinos/:id" element={<DetalleDestino />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="verificar-2fa" element={<Verificar2FA />} />

        <Route
          path="seguridad"
          element={
            <ProtectedRoute>
              <Seguridad />
            </ProtectedRoute>
          }
        />

        <Route
          path="mis-reservas"
          element={
            <ProtectedRoute role="ROLE_USER">
              <MisReservas />
            </ProtectedRoute>
          }
        />

        <Route
          path="admin"
          element={
            <ProtectedRoute role="ROLE_ADMIN">
              <Admin />
            </ProtectedRoute>
          }
        />
        <Route path="admin/destinos" element={<Navigate to="/admin?tab=destinos" replace />} />
        <Route path="admin/reservas" element={<Navigate to="/admin?tab=reservas" replace />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
