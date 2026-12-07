import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Auth from './pages/Auth'
import Competicoes from './pages/Competicoes'
import Equipes from './pages/Equipes'
import Inscricoes from './pages/Inscricoes'
import Conducao from './pages/Conducao'
import Admin from './pages/Admin'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/entrar" element={<Auth />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/competicoes" element={<Competicoes />} />
            <Route path="/equipes" element={<Equipes />} />
            <Route path="/inscricoes" element={<Inscricoes />} />
            <Route path="/conducao" element={<Conducao />} />
            <Route element={<ProtectedRoute adminOnly />}>
              <Route path="/admin" element={<Admin />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/competicoes" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
