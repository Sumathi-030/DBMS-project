import { Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import { GuestRoute, ProtectedRoute } from './components/RouteGuards';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import PatternView from './pages/PatternView';
import Yarns from './pages/Yarns';
import Tutorials from './pages/Tutorials';
import TutorialDetail from './pages/TutorialDetail';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Landing />} />

        <Route element={<GuestRoute />}>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:id" element={<ProjectDetail />} />
          <Route path="patterns/:id" element={<PatternView />} />
          <Route path="yarns" element={<Yarns />} />
          <Route path="tutorials" element={<Tutorials />} />
          <Route path="tutorials/:id" element={<TutorialDetail />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
