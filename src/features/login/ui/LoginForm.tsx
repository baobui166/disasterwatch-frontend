import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiError } from "@/shared/api";
import { errorMessage } from "@/shared/i18n";
import { Button, FormField } from "@/shared/ui";
import { loginSchema } from "../model/schema";
import { useLogin } from "../model/useLogin";

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useTranslation("auth");
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: false },
  });

  // On this form a 401 means wrong email or password, not an expired session.
  const failure = login.error
    ? login.error instanceof ApiError && login.error.status === 401
      ? t("login.invalidCredentials")
      : errorMessage(login.error)
    : null;

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={handleSubmit((values) => login.mutate(values, { onSuccess: () => onSuccess() }))}
    >
      <FormField
        id="login-email"
        label={t("fields.email")}
        type="email"
        inputMode="email"
        autoComplete="email"
        className="h-[46px] rounded-[14px]"
        autoCapitalize="none"
        error={errors.email?.message && t(errors.email.message)}
        {...register("email")}
      />
      <FormField
        id="login-password"
        label={t("fields.password")}
        type="password"
        autoComplete="current-password"
        className="h-[46px] rounded-[14px]"
        error={errors.password?.message && t(errors.password.message)}
        {...register("password")}
      />
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" className="size-4 accent-foreground" {...register("remember")} />
        {t("login.remember")}
      </label>
      {failure && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {failure}
        </p>
      )}
      <Button
        type="submit"
        className="h-12 w-full rounded-full bg-foreground text-base text-background hover:bg-foreground/90"
        disabled={login.isPending}
      >
        {login.isPending ? t("login.submitting") : t("login.submit")}
      </Button>
    </form>
  );
}
