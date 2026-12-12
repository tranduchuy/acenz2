import { describe, expect, it } from "vitest";
import {
  FORGOT_PASSWORD_SUCCESS_MESSAGE,
  forgotPasswordErrorMessage,
} from "./forgot-password-messages";

describe("forgotPasswordErrorMessage", () => {
  it.each([
    ["AUTH_EMAIL_REQUIRED", "email", "Vui lòng nhập email"],
    ["AUTH_EMAIL_INVALID", "email", "Email không đúng định dạng"],
    [
      "AUTH_RESET_LIMIT_EXCEEDED",
      "form",
      "Bạn đã yêu cầu đặt lại mật khẩu 2 lần trong 24 giờ. Vui lòng thử lại sau.",
    ],
    ["AUTH_INTERNAL_ERROR", "form", "Có lỗi xảy ra, vui lòng thử lại"],
  ])("maps %s to the %s message", (code, field, message) => {
    expect(forgotPasswordErrorMessage(code)).toEqual({ field, message });
  });

  it.each(["WHATEVER", null])("falls back to the generic form message for %j", (code) => {
    expect(forgotPasswordErrorMessage(code)).toEqual({
      field: "form",
      message: "Có lỗi xảy ra, vui lòng thử lại",
    });
  });
});

describe("FORGOT_PASSWORD_SUCCESS_MESSAGE", () => {
  it("says the link is valid for 30 minutes", () => {
    expect(FORGOT_PASSWORD_SUCCESS_MESSAGE).toContain("30 phút");
  });
});
