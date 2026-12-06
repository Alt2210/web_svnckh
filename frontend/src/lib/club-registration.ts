// Source: https://xaydungchinhsach.chinhphu.vn/chi-tiet-34-don-vi-hanh-chinh-cap-tinh-tu-12-6-2025-119250612141845533.htm
// Keep old free-text values intact; the selector offers an explicit update when submitting new details.
export const provinces = ['Hà Nội', 'Hải Phòng', 'Huế', 'Đà Nẵng', 'Cần Thơ', 'Thành phố Hồ Chí Minh', 'Cao Bằng', 'Điện Biên', 'Hà Tĩnh', 'Lai Châu', 'Lạng Sơn', 'Nghệ An', 'Quảng Ninh', 'Thanh Hóa', 'Sơn La', 'Tuyên Quang', 'Lào Cai', 'Thái Nguyên', 'Phú Thọ', 'Bắc Ninh', 'Hưng Yên', 'Ninh Bình', 'Quảng Trị', 'Quảng Ngãi', 'Gia Lai', 'Khánh Hòa', 'Lâm Đồng', 'Đắk Lắk', 'Đồng Nai', 'Tây Ninh', 'Vĩnh Long', 'Đồng Tháp', 'Cà Mau', 'An Giang'].sort((a, b) => a.localeCompare(b, 'vi'));
export const clubFields = ['Khoa học Tự nhiên', 'Kỹ thuật – Công nghệ', 'Khoa học Xã hội – Nhân văn, Kinh tế', 'Y dược', 'Liên ngành / Khác'];
export interface ClubRegistration {
    registration_type: 'official' | 'associate';
    founded_year: string;
    activity_period: string;
    academic_year_confirmed: boolean;
    representative_name: string;
    representative_role: string;
    representative_email: string;
    representative_phone: string;
    advisor_name: string;
    advisor_unit: string;
    advisor_contact: string;
    board_plan: string;
    establishment_document: string;
    rules_agreed: boolean;
}
export const emptyRegistration: ClubRegistration = { registration_type: 'official', founded_year: '', activity_period: '', academic_year_confirmed: false, representative_name: '', representative_role: '', representative_email: '', representative_phone: '', advisor_name: '', advisor_unit: '', advisor_contact: '', board_plan: '', establishment_document: '', rules_agreed: false };
export const membershipLabels: Record<string, string> = { official: 'Thành viên chính thức', associate: 'CLB liên kết', active: 'Có hiệu lực', suspended: 'Tạm dừng', withdrawn: 'Rút tên', revoked: 'Chấm dứt' };
export const registrationFieldLabels: Record<string, string> = { registration_type: 'Loại đăng ký', founded_year: 'Năm thành lập', activity_period: 'Khoảng hoạt động', academic_year_confirmed: 'Hoạt động liên tục tối thiểu một năm học', representative_name: 'Đầu mối Ban Chủ nhiệm', representative_role: 'Chức vụ', representative_email: 'Email đầu mối', representative_phone: 'Điện thoại đầu mối', advisor_name: 'Giảng viên / nhà khoa học cố vấn', advisor_unit: 'Đơn vị cố vấn', advisor_contact: 'Liên hệ cố vấn', board_plan: 'Ban Chủ nhiệm và kế hoạch', establishment_document: 'Tệp quyết định thành lập / công nhận', rules_agreed: 'Tán thành Quy chế' };
