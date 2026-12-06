export const FORUM_PATH = '/su-kien/dien-dan-svnckh-2026';
export const FORUM_FORM = '/dien-dan/2026/ho-so';
export const FORUM_CLOSE = '2026-12-11T00:00:00+07:00';
export const forumDocumentLabels: Record<string,string>={abstract:'Tóm tắt mở rộng',supervisor:'Xác nhận giảng viên',portrait:'Ảnh chân dung',student_card:'Thẻ sinh viên'};
export const forumFields = ['Trí tuệ nhân tạo và học máy', 'Xử lý ngôn ngữ tự nhiên', 'Thị giác máy tính', 'Khoa học dữ liệu', 'Robot và hệ thống tự hành', 'Mạng và truyền thông', 'An toàn thông tin', 'Hệ thống và kỹ thuật phần mềm', 'Liên ngành ứng dụng'];
export const forumLabels: Record<string, string> = { draft: 'Bản nháp', submitted: 'Đã tiếp nhận', resubmitted: 'Đã bổ sung', need_revision: 'Cần bổ sung trong 24 giờ', eligible: 'Hợp lệ – chờ xét chọn', selected: 'Được lựa chọn', reserve: 'Danh sách dự bị', rejected: 'Không được lựa chọn', accepted: 'Đã xác nhận tham dự', declined: 'Đã từ chối tham dự', council_scored: 'Hội đồng ghi nhận điểm xếp hạng' };
export interface ForumMember {
    id: string;
    name: string;
    university: string;
    major: string;
    year: string;
    email: string;
    student_id: string;
    club: string;
    presenter: boolean;
}
export interface ForumPayload {
    title: string;
    field: string;
    summary: string;
    questions: string[];
    members: ForumMember[];
    research_confirmed: boolean;
    unpublished_confirmed: boolean;
    attendance_confirmed: boolean;
    rules_confirmed: boolean;
    privacy_confirmed: boolean;
}
export interface ForumApplication {
    id: string;
    code: string;
    owner_id: string;
    status: string;
    payload: ForumPayload;
    version: number;
    note: string;
    revision_deadline: string | null;
    anonymous_checked: boolean;
    response: string;
    submitted_at: string | null;
    created_at: string;
}
export interface ForumDocument {
    id: string;
    kind: 'abstract' | 'supervisor' | 'portrait' | 'student_card';
    member_id: string;
    path: string;
    file_name: string;
    created_at: string;
}
export interface ForumHistory {
    id: string;
    status: string;
    note: string;
    created_at: string;
}
export interface ForumReview {
    id: string;
    reviewer: string;
    university: string;
    scores: number[];
    comment: string;
    total: number;
}
export const newForumMember = (): ForumMember => ({ id: crypto.randomUUID(), name: '', university: '', major: '', year: '', email: '', student_id: '', club: '', presenter: false });
export function emptyForum(): ForumPayload { return { title: '', field: forumFields[0], summary: '', questions: ['', ''], members: [{ ...newForumMember(), presenter: true }], research_confirmed: false, unpublished_confirmed: false, attendance_confirmed: false, rules_confirmed: false, privacy_confirmed: false }; }
export function forumOpen(settings: {
    accepting: boolean;
    opens_at: string;
    closes_at: string;
} | null | undefined, now = Date.now()) { return Boolean(settings?.accepting && Date.parse(settings.opens_at) <= now && now < Date.parse(settings.closes_at)); }
export const scoreTotal = (scores: number[]) => scores.reduce((sum, score, i) => sum + score * [.25, .25, .2, .15, .15][i], 0);
export const needsThirdReview = (reviews: {
    total: number;
}[]) => reviews.length === 2 && Math.abs(Number(reviews[0].total) - Number(reviews[1].total)) > 1;
