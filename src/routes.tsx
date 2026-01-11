import { Navigate, RouteObject, useLocation, useSearchParams } from 'react-router-dom';
import Index from './pages/Index';
import Auth from './pages/Auth';
import Ads from './pages/Ads';
import AdDetail from './pages/AdDetail';
import CreateAd from './pages/CreateAd';
import EditAd from './pages/EditAd';
import MyAds from './pages/MyAds';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Safety from './pages/Safety';
import HowItWorks from './pages/HowItWorks';
import Contact from './pages/Contact';
import BlogIndex from './pages/BlogIndex';
import BlogPost from './pages/BlogPost';
import NotFound from './pages/NotFound';

const AuthRedirect = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const mode = searchParams.get('mode');
  const to = mode === 'signup' ? '/signup' : '/login';
  if (location.pathname === '/auth' && location.search === '' && to === '/login') {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={to} replace />;
};

export const routes: RouteObject[] = [
  { path: '/', element: <Index /> },
  { path: '/auth', element: <AuthRedirect /> },
  { path: '/ads', element: <Ads /> },
  { path: '/rooms', element: <Ads /> },
  { path: '/rooms/:locationSlug', element: <Ads /> },
  { path: '/flatmates', element: <Ads /> },
  { path: '/flatmates/:locationSlug', element: <Ads /> },
  { path: '/find-a-room', element: <Navigate to="/rooms" replace /> },
  { path: '/find-flatmates', element: <Navigate to="/flatmates" replace /> },
  { path: '/post-ad', element: <Navigate to="/ads/create" replace /> },
  { path: '/login', element: <Auth /> },
  { path: '/signup', element: <Auth /> },
  { path: '/register', element: <Navigate to="/signup" replace /> },
  { path: '/ads/create', element: <CreateAd /> },
  { path: '/ads/:id', element: <AdDetail /> },
  { path: '/ads/:id/edit', element: <EditAd /> },
  { path: '/my-ads', element: <MyAds /> },
  { path: '/messages', element: <Messages /> },
  { path: '/messages/:conversationId', element: <Messages /> },
  { path: '/profile/:userId', element: <Profile /> },
  { path: '/settings', element: <Settings /> },
  { path: '/privacy', element: <Privacy /> },
  { path: '/terms', element: <Terms /> },
  { path: '/safety', element: <Safety /> },
  { path: '/how-it-works', element: <HowItWorks /> },
  { path: '/contact', element: <Contact /> },
  { path: '/blog', element: <BlogIndex /> },
  { path: '/blog/:slug', element: <BlogPost /> },
  { path: '*', element: <NotFound /> },
];
