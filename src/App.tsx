import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ScrollToTop } from "@/components/ScrollToTop";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Ads from "./pages/Ads";
import AdDetail from "./pages/AdDetail";
import CreateAd from "./pages/CreateAd";
import EditAd from "./pages/EditAd";
import MyAds from "./pages/MyAds";
import Messages from "./pages/Messages";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Safety from "./pages/Safety";
import HowItWorks from "./pages/HowItWorks";
import Contact from "./pages/Contact";
import BlogIndex from "./pages/BlogIndex";
import BlogPost from "./pages/BlogPost";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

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

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<AuthRedirect />} />
            <Route path="/ads" element={<Ads />} />
            <Route path="/rooms" element={<Ads />} />
            <Route path="/rooms/:locationSlug" element={<Ads />} />
            <Route path="/flatmates" element={<Ads />} />
            <Route path="/flatmates/:locationSlug" element={<Ads />} />
            <Route path="/find-a-room" element={<Navigate to="/rooms" replace />} />
            <Route path="/find-flatmates" element={<Navigate to="/flatmates" replace />} />
            <Route path="/post-ad" element={<Navigate to="/ads/create" replace />} />
            <Route path="/login" element={<Auth />} />
            <Route path="/signup" element={<Auth />} />
            <Route path="/ads/create" element={<CreateAd />} />
            <Route path="/ads/:id" element={<AdDetail />} />
            <Route path="/ads/:id/edit" element={<EditAd />} />
            <Route path="/my-ads" element={<MyAds />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/messages/:conversationId" element={<Messages />} />
            <Route path="/profile/:userId" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/safety" element={<Safety />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/blog" element={<BlogIndex />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
