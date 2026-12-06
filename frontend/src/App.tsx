import { lazy, Suspense, useEffect } from 'react';
import { navigate, useRoute } from './lib/navigation';
import { ProtectedRoute } from './components/ProtectedRoute';
import { useAuth } from './contexts/AuthContext';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const ClubApplicationsPage = lazy(() => import('./pages/ClubApplicationsPage'));
const ApplicationAdminPage = lazy(() => import('./pages/ApplicationAdminPage'));
const NewsPage = lazy(() => import('./pages/NewsPage'));
const NewsDetailPage = lazy(() => import('./pages/NewsPage').then(m=>({default:m.NewsDetailPage})));
const NewsAdminPage = lazy(() => import('./pages/NewsPage').then(m=>({default:m.NewsAdminPage})));
const ForumInfoPage = lazy(() => import('./pages/ForumInfoPage'));
const ForumApplicationsPage = lazy(() => import('./pages/ForumApplicationsPage'));
const ForumAdminPage = lazy(() => import('./pages/ForumAdminPage'));
const DocumentPage = lazy(() => import('./pages/DocumentPage'));
const DirectoryPage = lazy(() => import('./pages/DirectoryPage'));
const DirectoryAdminPage = lazy(() => import('./pages/DirectoryPage').then(m=>({default:m.DirectoryAdminPage})));
const EventDetailPage = lazy(() => import('./pages/EventsPage').then(m=>({default:m.EventDetailPage})));
const EventManagementPage = lazy(() => import('./pages/EventManagementPage'));
const EventEditorPage = lazy(() => import('./pages/EventManagementPage').then(m=>({default:m.EventEditorPage})));
const EventAttendeesPage = lazy(() => import('./pages/EventManagementPage').then(m=>({default:m.EventAttendeesPage})));
const MyEventRegistrationsPage = lazy(() => import('./pages/EventsPage').then(m=>({default:m.MyEventRegistrationsPage})));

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
  else if (route === '/su-kien/dien-dan-svnckh-2026') page = <ForumInfoPage />;
  else if (route === '/su-kien' || route === '/tin-tuc') page = <NewsPage />;
  else if (route.startsWith('/tin-tuc/')) page = <NewsDetailPage id={route.split('/')[2]} />;
  else if (route === '/dien-dan/2026/ho-so') page = <ProtectedRoute loginPath="/dang-nhap?next=forum"><ForumApplicationsPage /></ProtectedRoute>;
  else if (route.startsWith('/tai-lieu/')) page = <DocumentPage id={route.split('/')[2]} />;
  else if (route === '/thanh-vien') page = <DirectoryPage />;
  else if (route === '/admin/dien-dan') page = <ProtectedRoute admin><ForumAdminPage /></ProtectedRoute>;
  else if (route === '/admin/tin-tuc') page = <ProtectedRoute admin><NewsAdminPage /></ProtectedRoute>;
  else if (route === '/admin/thanh-vien') page = <ProtectedRoute admin><DirectoryAdminPage /></ProtectedRoute>;
  else if (route === '/admin/su-kien') page = <ProtectedRoute admin><EventManagementPage /></ProtectedRoute>;
  else if (route === '/admin/su-kien/tao') page = <ProtectedRoute admin><EventEditorPage /></ProtectedRoute>;
  else if (/^\/admin\/su-kien\/[^/]+\/sua$/.test(route)) page = <ProtectedRoute admin><EventEditorPage id={route.split('/')[3]} /></ProtectedRoute>;
  else if (/^\/admin\/su-kien\/[^/]+\/nguoi-tham-gia$/.test(route)) page = <ProtectedRoute admin><EventAttendeesPage id={route.split('/')[3]} /></ProtectedRoute>;
  else if (route === '/admin' || route.startsWith('/admin/')) page = <ProtectedRoute admin><ApplicationAdminPage /></ProtectedRoute>;
  else if (route === '/clb') page = <ProtectedRoute loginPath="/dang-nhap?next=clb"><ClubApplicationsPage /></ProtectedRoute>;
  else if (route.startsWith('/clb/')) page = <Redirect to="/clb" />;
  else if (route === '/hoat-dong') page = <Redirect to="/su-kien" />;
  else if (route.startsWith('/hoat-dong/')) page = <EventDetailPage id={route.split('/')[2]} />;
  else if (route === '/quan-ly-hoat-dong') page = <Redirect to="/admin/su-kien" />;
  else if (route === '/quan-ly-hoat-dong/tao') page = <Redirect to="/admin/su-kien/tao" />;
  else if (/^\/quan-ly-hoat-dong\/[^/]+\/(sua|nguoi-tham-gia)$/.test(route)) page = <Redirect to={`/admin/su-kien/${route.split('/').slice(2).join('/')}`} />;
  else if (route === '/dang-ky-hoat-dong') page = <ProtectedRoute><MyEventRegistrationsPage /></ProtectedRoute>;
  else if (['/tai-khoan', '/ho-so', '/bao-mat', '/dang-ky-hoat-dong'].includes(route) || route.startsWith('/quan-ly-hoat-dong/')) page = <Redirect to="/" />;
  else page = <div className="auth-page"><main className="auth-card"><h1>Không tìm thấy trang</h1><a className="p-btn" href="#/">Quay về trang chủ</a></main></div>;
  return <>{auth.callbackError && <aside className="auth-callback-notice" role="alert"><p>{auth.callbackError}</p><button onClick={auth.dismissCallbackError} aria-label="Đóng thông báo xác thực">×</button></aside>}<Suspense fallback={<div className="portal-loading" role="status">Đang tải trang…</div>}>{page}</Suspense></>;
}
