import { lazy, Suspense, useEffect } from 'react';
import { navigate, useRoute } from './lib/navigation';
import { ProtectedRoute } from './components/ProtectedRoute';
import { useAuth } from './contexts/AuthContext';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const ClubApplicationsPage = lazy(() => import('./pages/ClubApplicationsPage'));
const ApplicationAdminPage = lazy(() => import('./pages/ApplicationAdminPage'));
const UsersAdminPage = lazy(() => import('./pages/AdminPages').then((module) => ({ default: module.UsersAdminPage })));
const EventsPage = lazy(() => import('./pages/EventsPage'));
const EventDetailPage = lazy(() => import('./pages/EventsPage').then((module) => ({ default: module.EventDetailPage })));
const MyEventRegistrationsPage = lazy(() => import('./pages/EventsPage').then((module) => ({ default: module.MyEventRegistrationsPage })));
const EventManagementPage = lazy(() => import('./pages/EventManagementPage'));
const EventEditorPage = lazy(() => import('./pages/EventManagementPage').then((module) => ({ default: module.EventEditorPage })));
const EventAttendeesPage = lazy(() => import('./pages/EventManagementPage').then((module) => ({ default: module.EventAttendeesPage })));
const NewsEventsPage = lazy(() => import('./pages/ContentPages').then((module) => ({ default: module.NewsEventsPage })));
const NewsPostDetailPage = lazy(() => import('./pages/ContentPages').then((module) => ({ default: module.NewsPostDetailPage })));
const ForumSubmissionPage = lazy(() => import('./pages/ContentPages').then((module) => ({ default: module.ForumSubmissionPage })));
const NewsManagementPage = lazy(() => import('./pages/NewsManagementPage'));
const ForumAdminPage = lazy(() => import('./pages/ForumAdminPage'));
const AccountPage = lazy(() => import('./pages/AccountPage').then((module) => ({ default: module.AccountPage })));
const SecurityPage = lazy(() => import('./pages/SecurityPage'));
const ClubsPage = lazy(() => import('./pages/ClubsPage').then((module) => ({ default: module.ClubsPage })));
const ClubDetailPage = lazy(() => import('./pages/ClubsPage').then((module) => ({ default: module.ClubDetailPage })));

function Redirect({ to }: { to: string }) {
  useEffect(() => { navigate(to, true); }, [to]);
  return null;
}

export default function App() {
  const auth = useAuth();
  const current = useRoute();
  const route = current.split('?')[0];
  let page;
  if (route === '/' && new URLSearchParams(current.split('?')[1] || '').get('ho-so') === 'clb') page = <Redirect to="/clb" />;
  else if (route === '/') page = <LandingPage />;
  else if (route === '/dang-nhap') page = <AuthPage key="login" mode="login" />;
  else if (route === '/admin/dang-nhap') page = <Redirect to="/dang-nhap" />;
  else if (route === '/dang-ky') page = <AuthPage key="register" mode="register" />;
  else if (route === '/quen-mat-khau') page = <AuthPage key="forgot" mode="forgot" />;
  else if (route === '/dat-lai-mat-khau') page = <AuthPage key="reset" mode="reset" />;
  else if (route === '/admin/nguoi-dung') page = <ProtectedRoute admin><UsersAdminPage /></ProtectedRoute>;
  else if (route === '/admin/tin-tuc') page = <ProtectedRoute admin><NewsManagementPage /></ProtectedRoute>;
  else if (route === '/admin/dien-dan') page = <ProtectedRoute admin><ForumAdminPage /></ProtectedRoute>;
  else if (route === '/su-kien') page = <NewsEventsPage />;
  else if (route.startsWith('/su-kien/tin/')) page = <NewsPostDetailPage id={route.split('/')[3]} />;
  else if (route.startsWith('/su-kien/ho-so/')) page = <ProtectedRoute loginPath={`/dang-nhap?next=${encodeURIComponent(route)}`}><ForumSubmissionPage id={route.split('/')[3]} /></ProtectedRoute>;
  else if (route === '/dien-dan-svnckh-2026') page = <ForumSubmissionPage />;
  else if (route === '/hoat-dong') page = <EventsPage />;
  else if (route.startsWith('/hoat-dong/')) page = <EventDetailPage id={route.split('/')[2]} />;
  else if (route === '/dang-ky-hoat-dong') page = <ProtectedRoute><MyEventRegistrationsPage /></ProtectedRoute>;
  else if (route === '/quan-ly-hoat-dong') page = <ProtectedRoute><EventManagementPage /></ProtectedRoute>;
  else if (route === '/quan-ly-hoat-dong/tao') page = <ProtectedRoute><EventEditorPage /></ProtectedRoute>;
  else if (/^\/quan-ly-hoat-dong\/[^/]+\/sua$/.test(route)) page = <ProtectedRoute><EventEditorPage id={route.split('/')[2]} /></ProtectedRoute>;
  else if (/^\/quan-ly-hoat-dong\/[^/]+\/nguoi-tham-gia$/.test(route)) page = <ProtectedRoute><EventAttendeesPage id={route.split('/')[2]} /></ProtectedRoute>;
  else if (route === '/tai-khoan' || route === '/ho-so') page = <ProtectedRoute><AccountPage /></ProtectedRoute>;
  else if (route === '/bao-mat') page = <ProtectedRoute><SecurityPage /></ProtectedRoute>;
  else if (route === '/clb') page = <ProtectedRoute loginPath="/dang-nhap?next=clb"><ClubApplicationsPage /></ProtectedRoute>;
  else if (route === '/clb/tao') page = <ProtectedRoute loginPath="/dang-nhap?next=clb"><ClubsPage /></ProtectedRoute>;
  else if (/^\/clb\/[^/]+$/.test(route)) page = <ProtectedRoute><ClubDetailPage id={route.split('/')[2]} /></ProtectedRoute>;
  else if (route === '/admin' || route.startsWith('/admin/')) page = <ProtectedRoute><ApplicationAdminPage /></ProtectedRoute>;
  else if (route.startsWith('/clb/')) page = <Redirect to="/clb" />;
  else page = <div className="auth-page"><main className="auth-card"><h1>Không tìm thấy trang</h1><a className="p-btn" href="#/">Quay về trang chủ</a></main></div>;
  return <>{auth.callbackError && <aside className="auth-callback-notice" role="alert"><p>{auth.callbackError}</p><button onClick={auth.dismissCallbackError} aria-label="Đóng thông báo xác thực">×</button></aside>}<Suspense fallback={<div className="portal-loading" role="status">Đang tải trang…</div>}>{page}</Suspense></>;
}
