import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Banner, Button, TextField } from "@acenz/ui";
import { forgotPassword } from "../api/auth";
import {
  FORGOT_PASSWORD_SUCCESS_MESSAGE,
  forgotPasswordErrorMessage,
} from "../auth/forgot-password-messages";
import { AuthLayout } from "../components/AuthLayout";

type Status = "idle" | "submitting" | "success";

const TAGLINE = "Học IELTS mỗi ngày, tiến bộ từng band.";

const CARD =
  "flex flex-col gap-3 lg:gap-4 lg:rounded-lg lg:border lg:border-line lg:bg-surface-raised lg:p-8 lg:shadow-sm";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [emailError, setEmailError] = useState<string>();
  const [formError, setFormError] = useState<string>();

  const inFlight = useRef(false);

  const submitting = status === "submitting";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current || status === "success") return;
    inFlight.current = true;
    setEmailError(undefined);
    setFormError(undefined);
    setStatus("submitting");

    const result = await forgotPassword(email);
    inFlight.current = false;
    if (result.ok) {
      setStatus("success");
      return;
    }
    const { field, message } = forgotPasswordErrorMessage(result.code);
    if (field === "email") setEmailError(message);
    else setFormError(message);
    setStatus("idle");
  }

  return (
    <AuthLayout tagline={TAGLINE} brandPanelTestId="forgot-password-brand-panel">
      <div className="flex flex-col gap-1 lg:gap-2">
        <h1 className="m-0 text-h1">Quên mật khẩu</h1>
        {status !== "success" && (
          <p className="m-0 text-body text-ink-muted">
            Nhập email bạn đã đăng ký để nhận link đặt lại mật khẩu.
          </p>
        )}
      </div>

      {status === "success" ? (
        <div className={CARD} data-testid="forgot-password-success">
          <Banner tone="success">{FORGOT_PASSWORD_SUCCESS_MESSAGE}</Banner>
        </div>
      ) : (
        <form noValidate onSubmit={onSubmit} className={CARD}>
          {formError && (
            <div data-testid="forgot-password-form-error">
              <Banner tone="danger">{formError}</Banner>
            </div>
          )}
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="ban@email.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(undefined);
            }}
            error={emailError}
            disabled={submitting}
          />
          <Button
            variant="primary"
            type="submit"
            disabled={submitting}
            className="mt-2 h-12 w-full justify-center"
          >
            {submitting ? "Đang gửi…" : "Gửi link đặt lại mật khẩu"}
          </Button>
        </form>
      )}

      <Link
        to="/login"
        className="inline-flex min-h-11 items-center justify-center text-body-sm font-medium text-brand hover:text-brand-hover"
      >
        Quay lại đăng nhập
      </Link>
    </AuthLayout>
  );
}
