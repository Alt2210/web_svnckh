export function errorCode(error: unknown): string {
  return typeof error === 'object' && error && 'code' in error ? String(error.code || '') : '';
}
export function isRateLimitError(error: unknown): boolean {
  const code = errorCode(error);
  const message = error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String(error.message) : '';
  return ['over_email_send_rate_limit', 'over_request_rate_limit', 'client_email_cooldown'].includes(code)
    || Boolean(typeof error === 'object' && error && 'status' in error && error.status === 429)
    || /rate.?limit|too many requests|only request this after/i.test(message);
}
export function readableError(error: unknown): string {
  const code = errorCode(error);
  const text = error instanceof Error ? error.message : typeof error === 'object' && error && 'message' in error ? String(error.message) : 'Không thực hiện được thao tác. Vui lòng thử lại.';
  if (code === 'client_email_cooldown') return 'Vui lòng chờ hết thời gian tạm dừng trước khi gửi yêu cầu email tiếp theo.';
  if (code === 'auth_email_request_pending') return 'Yêu cầu email trước vẫn đang được xử lý. Vui lòng chờ kết quả.';
  if (code === 'over_email_send_rate_limit' || /email.*rate.?limit|rate.?limit.*email/i.test(text)) return 'Hệ thống đang giới hạn gửi email xác minh hoặc khôi phục. Hãy kiểm tra thư đã nhận và thư rác. Nếu chưa có email, vui lòng thử lại sau hoặc liên hệ quản trị để được hỗ trợ.';
  if (code === 'email_address_not_authorized' || /email address.*not authorized/i.test(text)) return 'Dịch vụ gửi email hiện chưa hỗ trợ gửi tới địa chỉ này. Vui lòng liên hệ quản trị để hoàn tất cấu hình email.';
  if (code === 'email_not_confirmed') return 'Bạn cần xác minh email trước khi đăng nhập.';
  if (code === 'over_request_rate_limit') return 'Có quá nhiều yêu cầu từ kết nối hiện tại. Vui lòng tạm dừng và thử lại sau.';
  if (/error sending (confirmation|recovery) email|smtp/i.test(text)) return 'Chưa gửi được email xác minh hoặc khôi phục. Vui lòng thử lại sau hoặc liên hệ quản trị.';
  if (/invalid login credentials/i.test(text)) return 'Email hoặc mật khẩu không đúng.';
  if (/email not confirmed/i.test(text)) return 'Bạn cần xác minh email trước khi đăng nhập.';
  if (isRateLimitError(error)) return 'Hệ thống đang tạm giới hạn yêu cầu. Vui lòng chờ một lúc rồi thử lại.';
  if (/failed to fetch|network/i.test(text)) return 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng.';
  if (/row.level|permission denied|not authorized/i.test(text)) return 'Bạn không có quyền thực hiện thao tác này hoặc cần xác thực hai bước.';
  return text;
}
