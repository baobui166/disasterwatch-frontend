import { zodResolver } from "@hookform/resolvers/zod";
import { Lock } from "lucide-react";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { User } from "@/entities/user";
import { ApiError } from "@/shared/api";
import { errorMessage } from "@/shared/i18n";
import { formatVnPhone } from "@/shared/lib";
import { Button, FormField, Input, Label, Panel } from "@/shared/ui";
import { profileSchema } from "../model/schema";
import { useUpdateMe } from "../model/useUpdateMe";

const fieldClass = "h-11 rounded-[10px] text-[15px] md:text-[15px]";

// The backend's answers that belong to one field, shown under it.
const FIELD_ERRORS = {
  WRONG_PASSWORD: ["currentPassword", "validation.wrongPassword"],
  SAME_PASSWORD: ["newPassword", "validation.samePassword"],
} as const;
const fieldOf = (error: unknown) =>
  error instanceof ApiError && error.code && error.code in FIELD_ERRORS
    ? FIELD_ERRORS[error.code as keyof typeof FIELD_ERRORS]
    : undefined;

const savedValues = (user: User) => ({
  name: user.name,
  phone: formatVnPhone(user.phone),
  currentPassword: "",
  newPassword: "",
});

// The account page's form, two cards and one "Save": the name and phone
// number the rescue teams call back (the email, the sign-in, shown but
// locked), and the password, changed only when a new one is typed. One
// request saves it all, or nothing when a check fails. "Cancel" puts back
// what is saved.
export function EditProfileForm({ user }: { user: User }) {
  const { t } = useTranslation("auth");
  const { t: tc } = useTranslation();
  const update = useUpdateMe();
  const schema = useMemo(() => profileSchema(user.email), [user.email]);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, dirtyFields },
  } = useForm({ resolver: zodResolver(schema), values: savedValues(user) });
  // Save shows once there is something to save: a changed name or phone, or
  // both password fields filled in. One password field alone (or the current
  // one the browser filled in by itself) is not a change yet.
  const [currentPassword, newPassword] = useWatch({
    control,
    name: ["currentPassword", "newPassword"],
  });
  const canSave =
    Boolean(dirtyFields.name || dirtyFields.phone) ||
    (currentPassword !== "" && newPassword !== "");
  const message = (key?: string) => (key ? t(key) : undefined);

  return (
    <form
      noValidate
      className="grid content-start gap-4 md:gap-6"
      onSubmit={handleSubmit(({ name, phone, currentPassword, newPassword }) => {
        const withPassword = newPassword !== "";
        update.mutate(
          withPassword ? { name, phone, currentPassword, newPassword } : { name, phone },
          {
            onSuccess: ({ user: next }) => {
              reset(savedValues(next));
              toast.success(t(withPassword ? "profile.savedWithPassword" : "profile.saved"));
            },
            onError: (error) => {
              const field = fieldOf(error);
              if (field) setError(field[0], { message: field[1] }, { shouldFocus: true });
            },
          },
        );
      })}
    >
      <Panel id="profile" title={tc("me.contact")} bodyClassName="grid gap-4">
        <div className="grid items-start gap-4 md:grid-cols-2">
          <FormField
            id="profile-name"
            label={t("fields.name")}
            autoComplete="name"
            className={fieldClass}
            error={message(errors.name?.message)}
            {...register("name")}
          />
          <FormField
            id="profile-phone"
            label={t("fields.phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={`${fieldClass} font-mono tabular-nums`}
            error={message(errors.phone?.message)}
            {...register("phone")}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="profile-email">{t("fields.email")}</Label>
          <div className="relative">
            <Lock
              aria-hidden
              strokeWidth={1.5}
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="profile-email"
              // The sign-in name, for password managers to file a new password under.
              autoComplete="username"
              readOnly
              value={user.email}
              aria-describedby="profile-email-message"
              className={`${fieldClass} border-transparent bg-muted/60 pl-9 text-muted-foreground shadow-none focus-visible:border-transparent`}
            />
          </div>
          <p id="profile-email-message" className="text-[13px] text-muted-foreground">
            {t("profile.emailLocked")}
          </p>
        </div>
      </Panel>

      <Panel id="password" title={tc("me.password")} bodyClassName="grid gap-4">
        <div className="grid items-start gap-4 md:grid-cols-2">
          <FormField
            id="password-current"
            label={t("passwordChange.current")}
            type="password"
            autoComplete="current-password"
            className={fieldClass}
            error={message(errors.currentPassword?.message)}
            {...register("currentPassword")}
          />
          <FormField
            id="password-new"
            label={t("passwordChange.new")}
            type="password"
            autoComplete="new-password"
            className={fieldClass}
            hint={t("password.hint")}
            error={message(errors.newPassword?.message)}
            {...register("newPassword")}
          />
        </div>
        <p className="text-[13px] text-muted-foreground">{t("passwordChange.note")}</p>
      </Panel>

      {update.error && !fieldOf(update.error) && (
        <p role="alert" className="rounded-[10px] bg-destructive/10 p-3 text-sm text-destructive">
          {errorMessage(update.error)}
        </p>
      )}
      {(canSave || update.isPending) && (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" className="h-10 rounded-full px-4" disabled={update.isPending}>
            {update.isPending ? t("profile.saving") : t("profile.save")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-full px-4 shadow-none"
            disabled={update.isPending}
            onClick={() => {
              update.reset();
              reset(savedValues(user));
            }}
          >
            {t("profile.cancel")}
          </Button>
        </div>
      )}
    </form>
  );
}
