import { Routes, Route } from 'react-router-dom';
import PublicLayout from './pages/PublicLayout.jsx';
import Home from './pages/Home.jsx';
import Events from './pages/Events.jsx';
import EventDetail from './pages/EventDetail.jsx';
import Blog from './pages/Blog.jsx';
import Post from './pages/Post.jsx';
import Music from './pages/Music.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import NotFound from './pages/NotFound.jsx';
import SectionGate from './pages/SectionOff.jsx';
import AdminLayout from './admin/AdminLayout.jsx';
import Login from './admin/Login.jsx';
import ResetPassword from './admin/ResetPassword.jsx';
import Dashboard from './admin/Dashboard.jsx';
import EventsAdmin from './admin/EventsAdmin.jsx';
import PostsAdmin from './admin/PostsAdmin.jsx';
import MusicAdmin from './admin/MusicAdmin.jsx';
import MediaAdmin from './admin/MediaAdmin.jsx';
import SettingsAdmin from './admin/SettingsAdmin.jsx';
import { PlayerProvider } from './player/PlayerProvider.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin/restablecer" element={<ResetPassword />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="eventos" element={<EventsAdmin />} />
        <Route path="publicaciones" element={<PostsAdmin />} />
        <Route path="musica" element={<MusicAdmin />} />
        <Route path="multimedia" element={<MediaAdmin />} />
        <Route path="apariencia" element={<SettingsAdmin section="appearance" />} />
        <Route path="configuracion" element={<SettingsAdmin section="general" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route element={<PlayerProvider><PublicLayout /></PlayerProvider>}>
        <Route index element={<Home />} />
        <Route path="eventos" element={<SectionGate name="events"><Events /></SectionGate>} />
        <Route path="eventos/:slug" element={<SectionGate name="events"><EventDetail /></SectionGate>} />
        <Route path="diario" element={<SectionGate name="blog"><Blog /></SectionGate>} />
        <Route path="diario/:slug" element={<SectionGate name="blog"><Post /></SectionGate>} />
        <Route path="musica" element={<SectionGate name="music"><Music /></SectionGate>} />
        <Route path="sobre-mi" element={<SectionGate name="about"><About /></SectionGate>} />
        <Route path="contacto" element={<SectionGate name="contact"><Contact /></SectionGate>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
