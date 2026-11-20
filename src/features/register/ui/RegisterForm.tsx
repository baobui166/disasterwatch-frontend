import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/i18n";
import { Button, FormField } from "@/shared/ui";
import { registerSchema } from "../model/schema";
import { useRegister } from "../model/useRegister";

export function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useTranslation("auth");
  const signUp = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", phone: "" },
  });

  const message = (key?: string) => (key ? t(key) : undefined);

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={handleSubmit((values) => signUp.mutate(values, { onSuccess: () => onSuccess() }))}
    >
      <FormField
        id="register-name"
        label={t("fields.name")}
        autoComplete="name"
        error={message(errors.name?.message)}
        {...register("name")}
      />
      <FormField
        id="register-email"
        label={t("fields.email")}
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        error={message(errors.email?.message)}
        {...register("email")}
      />
      <FormField
        id="register-password"
        label={t("fields.password")}
        type="password"
        autoComplete="new-password"
        hint={t("password.hint")}
        error={message(errors.password?.message)}
        {...register("password")}
      />
      <FormField
        id="register-phone"
        label={t("fields.phone")}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        error={message(errors.phone?.message)}
        {...register("phone")}
      />
      {signUp.error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {errorMessage(signUp.error)}
        </p>
      )}
      <Button type="submit" className="h-11 w-full text-base" disabled={signUp.isPending}>
        {signUp.isPending ? t("register.submitting") : t("register.submit")}
      </Button>
    </form>
  );
}
