import { useState, type FormEvent } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { Notice } from '../../components/PortalLayout';
import { membershipRequests, requestMembershipChange } from '../../services/directory.service';
import { loadClubDetails, uploadClubDocument } from '../../services/clubs.service';
import { readableError } from '../../lib/errors';
import { membershipLabels } from '../../lib/club-registration';
export function MembershipChangeForm({ club }: {
    club: string;
}) {
    const auth = useAuth();
    const q = useAsyncData(() => membershipRequests(club), 'membership-requests:' + club);
    const [busy, setBusy] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState('');
    async function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); setBusy(true); setError(''); setMessage(''); try {
        const file = f.get('document') as File;
        await uploadClubDocument(auth.session!.user.id, club, file);
        const details = await loadClubDetails(club);
        const doc = details.documents[details.documents.length - 1];
        if (!doc)
            throw new Error('Chưa tải được văn bản.');
        await requestMembershipChange(club, String(f.get('type')), String(f.get('effective')), doc.path, String(f.get('note')));
        setMessage('Đã gửi đề nghị. Tư cách hiện tại chỉ thay đổi sau quyết định của đơn vị có thẩm quyền.');
        form.reset();
        q.reload();
    }
    catch (err) {
        setError(readableError(err));
    }
    finally {
        setBusy(false);
    } }
    return <section className="p-card"><h2>Đề nghị tạm dừng / rút khỏi Mạng lưới</h2><p>Thông báo trước ít nhất 15 ngày, kèm văn bản có xác nhận của trường hoặc Đoàn–Hội chủ quản. Văn bản và lịch sử được lưu riêng tư.</p>{(error || q.error) && <Notice tone="error">{error || q.error}</Notice>}{message && <Notice tone="success">{message}</Notice>}<ul>{q.data?.map(r => <li key={r.id}>{membershipLabels[r.request_type]} · ngày đề nghị hiệu lực {r.effective_at} · {r.status === 'pending' ? 'Đang chờ xử lý' : 'Đã xử lý'}</li>)}</ul>{!q.data?.some(r => r.status === 'pending') && <form className="p-form" onSubmit={e => { void submit(e); }}><fieldset disabled={busy || q.loading}><label>Đề nghị<select name="type"><option value="suspended">Tạm dừng</option><option value="withdrawn">Rút tên</option></select></label><label>Ngày đề nghị hiệu lực<input name="effective" type="date" required/></label><label>Lý do<textarea name="note" required minLength={5} maxLength={3000}/></label><label>Văn bản có xác nhận (PDF, tối đa 10 MB)<input name="document" type="file" accept="application/pdf,.pdf" required/></label><button className="p-btn">Gửi đề nghị</button></fieldset></form>}</section>;
}
