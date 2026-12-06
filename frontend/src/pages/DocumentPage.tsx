import { PortalLayout } from '../components/PortalLayout';
import documentData from '../data/documents.json';
interface DocumentBlock {
    type: string;
    text?: string;
    rows?: string[][];
}
const documents = documentData as {
    id: string;
    title: string;
    filename: string;
    blocks: DocumentBlock[];
}[];
export default function DocumentPage({ id }: {
    id: string;
}) {
    const doc = documents.find(d => d.id === id);
    if (id === 'xac-nhan-giang-vien')
        return <PortalLayout title="Xác nhận của giảng viên hướng dẫn"><button className="p-btn no-print" onClick={() => window.print()}>In / Lưu PDF</button><article className="p-card document-reader supervisor-template"><h2>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h2><p>Độc lập – Tự do – Hạnh phúc</p><h2>XÁC NHẬN CỦA GIẢNG VIÊN HƯỚNG DẪN</h2><p>Về việc tham dự Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026</p><p>Kính gửi: Ban Tổ chức Diễn đàn.</p><p>Tôi tên là: ................................................................................................</p><p>Đơn vị công tác: ......................................................................................</p><p>Email / điện thoại: ...................................................................................</p><p>Là giảng viên hướng dẫn đề tài: ...............................................................</p><p>Nhóm sinh viên thực hiện (họ tên, trường): ...............................................</p><p>................................................................................................................</p><p>Tôi xác nhận:</p><ol><li>Công trình nghiên cứu do các sinh viên nêu trên trực tiếp thực hiện.</li><li>Tôi đồng ý để nhóm trình bày công khai các nội dung trong hồ sơ tại Diễn đàn ngày 19/12/2026 tại Trường Đại học VinUni.</li><li>Việc trình bày không vi phạm các cam kết, thỏa thuận bảo mật với đối tác hoặc cơ quan tài trợ (nếu có).</li></ol><p>..................., ngày ........ tháng ........ năm 2026</p><div className="signature-space">GIẢNG VIÊN HƯỚNG DẪN<br />(Ký, ghi rõ họ tên)</div><small className="no-print">Mẫu tham khảo được soạn theo Điều 1–2 của Thể lệ. Nếu BTC cung cấp mẫu riêng, sử dụng mẫu của BTC. Sau khi ký, nộp bản PDF.</small></article></PortalLayout>;
    if (!doc)
        return <PortalLayout title="Không tìm thấy tài liệu"><a href="#/">Về trang chủ</a></PortalLayout>;
    return <PortalLayout title={doc.title} subtitle="Nội dung theo bản tài liệu được cung cấp; số và ngày ban hành giữ nguyên như bản gốc."><div className="page-actions no-print"><a className="p-btn" href={`${import.meta.env.BASE_URL}documents/${doc.filename}`} download>Tải bản Word gốc</a><button className="p-btn secondary" onClick={() => window.print()}>In / Lưu PDF</button></div><article className="p-card document-reader">{doc.blocks.map((block, i) => block.type === 'table' ? <div className="p-table-wrap" key={i}><table className="p-table"><tbody>{block.rows?.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c} style={{ whiteSpace: 'pre-wrap' }}>{cell}</td>)}</tr>)}</tbody></table></div> : <p key={i}>{block.text}</p>)}</article></PortalLayout>;
}
