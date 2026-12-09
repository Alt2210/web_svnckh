import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Eye, EyeOff, ShieldCheck, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { isConfigured, signUp, signIn, requestPasswordReset, updatePassword, signOutSession, resendConfirmation } from '../services/auth.service';
import { useEmailCooldown } from '../hooks/useEmailCooldown';
import { readableError } from '../lib/errors';
import { navigate, useRoute } from '../lib/navigation';
import { Notice } from '../components/PortalLayout';
import { destinationFor,rememberDestination,rememberedDestination,clearDestination } from '../lib/auth-destination';

type Mode = 'login' | 'register' | 'forgot' | 'reset';
const content: Record<Mode, [string, string, string]> = {
  login: ['Chào mừng trở lại.', 'Đăng nhập để quản lý hồ sơ và kết nối câu lạc bộ của bạn.', 'Đăng nhập'],
  register: ['Bắt đầu một kết nối mới.', 'Tạo tài khoản bằng email cá nhân. Bạn không cần sử dụng email của trường.', 'Tạo tài khoản'],
  forgot: ['Tìm lại kết nối.', 'Nhập email để nhận hướng dẫn đặt lại mật khẩu.', 'Gửi hướng dẫn'],
  reset: ['Đặt mật khẩu mới.', 'Sử dụng mật khẩu riêng cho tài khoản Mạng lưới của bạn.', 'Lưu mật khẩu mới'],
};

export default function AuthPage({ mode }: { mode: Mode }) {
  const auth = useAuth();
  const nextParam = new URLSearchParams(useRoute().split('?')[1] || '').get('next') || rememberedDestination();
  const nextDestination = destinationFor(nextParam);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [completed, setCompleted] = useState(false);
  const inFlight = useRef(false);
  const cooldown = useEmailCooldown();
  const emailAction = mode === 'register' || mode === 'forgot';
  const [title, description, button] = content[mode];
  useEffect(() => {
    rememberDestination(nextParam);
    if (auth.session && !auth.loading && ['login', 'register'].includes(mode)) { clearDestination(); navigate(nextDestination || (auth.roles.includes('admin') ? '/admin/ho-so' : '/clb'), true); }
  }, [auth.session, auth.loading, auth.roles, mode, nextParam, nextDestination]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || (emailAction && cooldown > 0)) return;
    inFlight.current = true;
    setBusy(true); setVisible(false); setError(''); setMessage('');
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password') || '');
    try {
      if (mode === 'register') {
        if (password !== data.get('confirm')) throw new Error('Hai mật khẩu chưa trùng nhau.');
        await signUp(email.trim(), password, String(data.get('full_name')).trim());
        setCompleted(true);
        setMessage('Vui lòng kiểm tra email và mở liên kết xác minh để hoàn tất đăng ký. Nếu đã có tài khoản, bạn có thể đăng nhập hoặc đặt lại mật khẩu.');
      } else if (mode === 'forgot') {
        await requestPasswordReset(email.trim());
        setCompleted(true);
        setMessage('Nếu email đủ điều kiện, bạn sẽ nhận được liên kết đặt lại mật khẩu. Vui lòng kiểm tra cả thư mục thư rác.');
      } else if (mode === 'reset') {
        if (!auth.session) throw new Error('Vui lòng mở liên kết khôi phục còn hiệu lực từ email.');
        if (password !== data.get('confirm')) throw new Error('Hai mật khẩu chưa trùng nhau.');
        await updatePassword(password);
        await signOutSession(true);
        setMessage('Đã cập nhật mật khẩu và đăng xuất các phiên. Bạn có thể đăng nhập lại.');
      } else {
        await signIn(email.trim(), password);
      }
    } catch (err) { setError(readableError(err)); } finally { setBusy(false); inFlight.current = false; }
  }

  async function resend() {
    if (inFlight.current || cooldown > 0) return;
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Nhập địa chỉ email hợp lệ ở ô Email cá nhân trước khi yêu cầu gửi lại.');
      return;
    }
    inFlight.current = true; setBusy(true); setError(''); setMessage('');
    try {
      if (mode === 'forgot') await requestPasswordReset(email.trim());
      else await resendConfirmation(email.trim());
      auth.dismissCallbackError();
      setMessage(mode === 'forgot' ? 'Đã yêu cầu gửi lại hướng dẫn đặt mật khẩu. Hãy mở thư mới nhất trong hộp thư hoặc thư rác.' : 'Nếu địa chỉ này còn cần xác minh, hệ thống sẽ gửi liên kết mới. Hãy mở thư mới nhất trong hộp thư hoặc thư rác; liên kết cũ có thể đã hết hạn hoặc đã được sử dụng. Nếu đã xác minh thành công, bạn có thể đăng nhập bằng mật khẩu.');
    } catch (err) { setError(readableError(err)); } finally { setBusy(false); inFlight.current = false; }
  }

  return <div className="auth-page">
    <aside className="auth-story"><a className="auth-logo" href="#/"><img src={`${import.meta.env.BASE_URL}assets/logo-white.svg`} alt="" />SVNCKH-NET</a><div><span className="portal-eyebrow">KẾT NỐI TRI THỨC TRẺ</span><h2>Mỗi tài khoản.<br />Một khởi đầu<br /><em>nhiều khả năng.</em></h2><p>Cùng xây dựng một cộng đồng nghiên cứu sinh viên minh bạch, kết nối và không ngừng phát triển.</p></div><span className="auth-story-foot"><ShieldCheck size={18} />Hồ sơ riêng tư. Kết nối có trách nhiệm.</span></aside>
    <main className="auth-panel"><a className="auth-back" href="#/"><ArrowLeft size={17} />Trang chủ</a><div className="auth-form-wrap"><span className="portal-eyebrow">TÀI KHOẢN MẠNG LƯỚI</span><h1>{title}</h1><p>{description}</p>
      {!isConfigured && <Notice>Cổng tài khoản đang được chuẩn bị. Biểu mẫu sẽ được mở sau khi hoàn tất kết nối hệ thống.</Notice>}{error && <Notice tone="error">{error}</Notice>}{message && <Notice tone="success">{message}</Notice>}
      {completed && emailAction ? <section className="auth-email-result" aria-label="Hướng dẫn kiểm tra email"><Mail size={32} aria-hidden="true" /><h2>Kiểm tra hộp thư của bạn</h2><p>Địa chỉ đã nhập: <strong>{email.trim()}</strong></p><p>Mở liên kết trong email để {mode === 'forgot' ? 'đặt lại mật khẩu' : 'hoàn tất xác minh'}. Hãy kiểm tra cả mục Spam / Thư rác.</p><button className="p-btn secondary" disabled={busy || cooldown > 0} onClick={() => { void resend(); }}>{busy ? 'Đang gửi…' : cooldown > 0 ? `Gửi lại sau ${cooldown}s` : 'Gửi lại email'}</button><button className="text-button" disabled={busy} onClick={() => { setCompleted(false); setMessage(''); setError(''); }}>Sử dụng email khác</button><small>Nếu vẫn chưa nhận được thư, hãy thử lại sau hoặc liên hệ quản trị.</small></section> : <form onSubmit={(e) => { void submit(e); }} className="p-form"><fieldset disabled={busy || !isConfigured}>
        {mode === 'register' && <label>Họ và tên<input name="full_name" autoComplete="name" minLength={2} maxLength={120} placeholder="Nguyễn Văn An" required /></label>}
        {mode !== 'reset' && <label>Email cá nhân<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="ban@example.com" maxLength={254} required /></label>}
        {mode !== 'forgot' && <label>Mật khẩu<span className="password-field"><input type={visible ? 'text' : 'password'} name="password" autoComplete={['register', 'reset'].includes(mode) ? 'new-password' : 'current-password'} minLength={['register', 'reset'].includes(mode) ? 10 : 1} maxLength={128} required /><button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button></span>{['register', 'reset'].includes(mode) && <small>Tối thiểu 10 ký tự; nên kết hợp chữ, số và ký tự đặc biệt.</small>}</label>}
        {['register', 'reset'].includes(mode) && <label>Nhập lại mật khẩu<input type={visible ? 'text' : 'password'} name="confirm" autoComplete="new-password" minLength={10} maxLength={128} required /></label>}
        {mode === 'register' && <label className="p-checkbox"><input type="checkbox" required /><span>Tôi đồng ý để hệ thống xử lý thông tin tài khoản phục vụ hoạt động Mạng lưới. Thông tin liên hệ cá nhân không công khai mặc định.</span></label>}
        {emailAction && cooldown > 0 && <p className="auth-email-pause">Tạm dừng yêu cầu email tiếp theo trong {cooldown} giây. Nếu đã nhận được thư, bạn có thể mở liên kết ngay.</p>}
        <button className="p-btn" disabled={!isConfigured || busy || (emailAction && cooldown > 0) || (mode === 'reset' && !auth.session)}>{busy ? 'Đang xử lý…' : emailAction && cooldown > 0 ? `Vui lòng chờ ${cooldown}s` : button}<ArrowUpRight size={18} /></button>
      </fieldset></form>}
      {mode === 'login' && <div className="auth-links"><a href="#/quen-mat-khau">Quên mật khẩu?</a><a href={nextDestination ? `#/dang-ky?next=${nextParam}` : '#/dang-ky'}>Tạo tài khoản</a></div>}
      {mode === 'login' && <section className="auth-confirmation-help"><p>Chưa xác minh email hoặc liên kết đã hết hạn? Nhập email ở trên rồi yêu cầu liên kết mới.</p><button type="button" className="text-button" disabled={!isConfigured || busy || cooldown > 0} onClick={() => { void resend(); }}>{cooldown > 0 ? `Gửi lại email xác minh sau ${cooldown}s` : 'Gửi lại email xác minh'}</button></section>}
      {['register', 'forgot', 'reset'].includes(mode) && <p className="auth-switch">Đã có tài khoản? <a href={nextDestination ? `#/dang-nhap?next=${nextParam}` : '#/dang-nhap'}>Đăng nhập</a></p>}
    </div></main>
  </div>;
}
