import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RecepcionPage from './pages/RecepcionPage';
import CajaPage from './pages/CajaPage';
import RoomServicePage from './pages/RoomServicePage';
import LimpiezaPage from './pages/LimpiezaPage';
import AlmacenPage from './pages/AlmacenPage';
import HabitacionesAdminPage from './pages/HabitacionesAdminPage';
import ReservasPage from './pages/ReservasPage';
import ClientesPage from './pages/ClientesPage';
import PersonalPage from './pages/PersonalPage';
import UsuariosPage from './pages/UsuariosPage';

function PrivateRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="recepcion" element={<RecepcionPage />} />
            <Route path="reservas" element={<ReservasPage />} />
            <Route path="room-service" element={<RoomServicePage />} />
            <Route path="caja" element={<CajaPage />} />
            <Route path="habitaciones" element={<HabitacionesAdminPage />} />
            <Route path="limpieza" element={<LimpiezaPage />} />
            <Route path="almacen" element={<AlmacenPage />} />
            <Route path="clientes" element={<ClientesPage />} />
            <Route path="personal" element={<PersonalPage />} />
            <Route path="usuarios" element={<UsuariosPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
