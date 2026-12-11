import { AUTH_ERROR, type AuthErrorCode } from "@acenz/shared";

export type ForgotPasswordMessage = { field: "email" | "form"; message: string };

export const FORGOT_PASSWORD_SUCCESS_MESSAGE =
  "Nếu email này đã đăng ký, chúng tôi đã gửi link đặt lại mật khẩu. Link có hiệu lực trong 30 phút.";

const GENERIC: ForgotPasswordMessage = {
  field: "form",
  message: "Có lỗi xảy ra, vui lòng thử lại",
};

const MESSAGES: Partial<Record<AuthErrorCode, ForgotPasswordMessage>> = {
  [AUTH_ERROR.EMAIL_REQUIRED]: { field: "email", message: "Vui lòng nhập email" },
  [AUTH_ERROR.EMAIL_INVALID]: { field: "email", message: "Email không đúng định dạng" },
  [AUTH_ERROR.RESET_LIMIT_EXCEEDED]: {
    field: "form",
    message: "Bạn đã yêu cầu đặt lại mật khẩu 2 lần trong 24 giờ. Vui lòng thử lại sau.",
  },
  [AUTH_ERROR.INTERNAL_ERROR]: GENERIC,
};

export function forgotPasswordErrorMessage(code: string | null): ForgotPasswordMessage {
  return (
    (code !== null && Object.hasOwn(MESSAGES, code)
      ? MESSAGES[code as AuthErrorCode]
      : undefined) ?? GENERIC
  );
}
