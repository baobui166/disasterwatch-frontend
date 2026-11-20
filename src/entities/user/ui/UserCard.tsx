import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui";
import type { User } from "../model/types";

export function UserCard({ user }: { user: User }) {
  const { t } = useTranslation();
  const rows = [
    [t("me.name"), user.user_name],
    [t("me.email"), user.user_email],
    [t("me.phone"), user.user_phone || t("me.noPhone")],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{user.user_name}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3">
          {rows.map(([label, value]) => (
            <div key={label} className="grid gap-0.5">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
