import { useEffect, useMemo, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  type AdminHelpRequest,
  type AdminRequestDetail,
  CATEGORY_ICON,
  isOpen,
  REJECT_REASONS,
  type RejectReason,
  type StatusChangeBody,
  useOpenCountByTeam,
} from "@/entities/help-request";
import { useTeams } from "@/entities/team";
import { LIMITS } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { cn, isTyping } from "@/shared/lib";
import { Button, Kbd } from "@/shared/ui";
import { useAssignTeam, useChangeStatus } from "../model/mutations";
import { TeamSection } from "./TeamSection";

// The decision on one request (admin-dashboard-flow 5.3-5.6). `children` is
// what the admin reads first (the facts); below come the team, the internal
// note and, kept at the foot of the panel, one button for the usual next
// step: verify and send the team the system chose, or mark done. Refusing
// asks for one of the fixed reasons, the sentence the sender will read shown
// beside it. Keys: V verify, D done, X refuse, Esc back.
export function ReviewRequest({
  detail,
  onDecided,
  onTeamChange,
  children,
}: {
  detail: AdminRequestDetail;
  // After a change of status made here, with the request as it now is.
  onDecided?: (request: AdminHelpRequest) => void;
  // The team the request goes (or would go) to, as it changes: for the map.
  onTeamChange?: (teamId: string | null) => void;
  children: React.ReactNode;
}) {
  const { t } = useTranslation("admin");
  const { request } = detail;
  const { data: teamList } = useTeams();
  // Each team's load as the live queue has it, not as it was when the teams
  // were fetched.
  const openByTeam = useOpenCountByTeam();
  const teams = useMemo(
    () => (teamList ?? []).map((x) => ({ ...x, openCount: openByTeam.get(x.id) ?? 0 })),
    [teamList, openByTeam],
  );
  const change = useChangeStatus();
  const assign = useAssignTeam();

  const [rejecting, setRejecting] = useState(false);
  // The team picked by hand; undefined keeps the system's choice.
  const [choice, setChoice] = useState<string | null | undefined>(undefined);
  const [reason, setReason] = useState<RejectReason | null>(null);
  const [duplicateOf, setDuplicateOf] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const open = isOpen(request);
  const pending = request.status === "pending";
  const teamId = pending
    ? choice !== undefined
      ? choice
      : (detail.teams?.suggestedId ?? null)
    : request.teamId;
  const busy = change.isPending || assign.isPending;
  const reportTeam = useRef(onTeamChange);
  useEffect(() => {
    reportTeam.current = onTeamChange;
  });
  // No team on the map while refusing.
  useEffect(() => reportTeam.current?.(open && !rejecting ? teamId : null), [open, rejecting, teamId]);
  // Mid-sentence in the toasts: "Đã xác minh yêu cầu sơ tán của …".
  const category = t(`request:category.${request.category}`).toLowerCase();

  // One change at a time: a held key or a double click sends it once.
  const sending = useRef(false);
  const decide = (body: Omit<StatusChangeBody, "from">) => {
    if (sending.current) return;
    sending.current = true;
    const trimmed = note.trim();
    change.mutate(
      { id: request.id, body: { from: request.status, ...body, ...(trimmed && { note: trimmed }) } },
      {
        onSuccess: ({ request: next }) => {
          toast(t(`toast.${next.status}`, { category, name: request.contactName }));
          setNote("");
          setRejecting(false);
          onDecided?.(next);
        },
        onError: (error) => toast.error(errorMessage(error)),
        onSettled: () => {
          sending.current = false;
        },
      },
    );
  };
  const verify = () => decide({ to: "verified", teamId });
  const complete = () => decide({ to: "completed" });
  const reject = () => {
    if (!reason) return;
    decide({
      to: "rejected",
      reason,
      ...(reason === "duplicate" && duplicateOf && { duplicateOf }),
    });
  };

  // Pending: the choice waits for the verify button. Verified: the team
  // changes at once.
  const onTeam = (id: string | null) => {
    if (pending) return setChoice(id);
    if (id === request.teamId || sending.current) return;
    sending.current = true;
    assign.mutate(
      { id: request.id, teamId: id },
      {
        onSuccess: () => {
          const name = teams.find((x) => x.id === id)?.name;
          toast(name ? t("team.assigned", { team: name }) : t("team.unassigned"));
        },
        onError: (error) => toast.error(errorMessage(error)),
        onSettled: () => {
          sending.current = false;
        },
      },
    );
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target) || rejecting || busy) return;
      const key = event.key.toLowerCase();
      if (key === "v" && pending) {
        event.preventDefault();
        verify();
      } else if (key === "d" && !pending) {
        event.preventDefault();
        complete();
      } else if (key === "x") {
        event.preventDefault();
        setRejecting(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Esc leaves the refusal and keeps the request open. In the capture phase,
  // so it is always seen before the page's own Esc, which closes the request.
  useEffect(() => {
    if (!open || !rejecting) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || isTyping(event.target)) return;
      event.preventDefault();
      setRejecting(false);
    };
    window.addEventListener("keydown", onEscape, true);
    return () => window.removeEventListener("keydown", onEscape, true);
  }, [open, rejecting]);

  const action = "h-11 rounded-xl text-sm font-semibold";

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid gap-4 px-4 py-4 md:px-6 md:py-5">
          {children}

          {open && !rejecting && (
            <TeamSection detail={detail} teams={teams} value={teamId} onChange={onTeam} />
          )}

          {open && rejecting && (
            <RejectForm
              detail={detail}
              reason={reason}
              onReason={setReason}
              duplicateOf={duplicateOf}
              onDuplicateOf={setDuplicateOf}
            />
          )}

          {open && (
            <div className="grid gap-2">
              <label htmlFor="admin-note" className="flex items-center gap-1.5 text-sm font-medium">
                {t("note.label")}
                <span className="ml-auto inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
                  <Lock aria-hidden className="size-3.5" />
                  {t("note.private")}
                </span>
              </label>
              <textarea
                id="admin-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={LIMITS.NOTE}
                rows={3}
                placeholder={t("note.placeholder")}
                className="min-h-[72px] rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            </div>
          )}
        </div>
      </div>

      {open && (
        <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] gap-2 border-t border-border bg-card px-4 py-3 md:px-6 md:py-4">
          {rejecting ? (
            <>
              <Button variant="destructive" className={action} disabled={!reason || busy} onClick={reject}>
                {busy ? t("actions.saving") : t("actions.confirmReject")}
              </Button>
              <Button variant="outline" className={cn(action, "px-4")} onClick={() => setRejecting(false)}>
                {t("actions.back")}
              </Button>
            </>
          ) : (
            <>
              <Button className={action} disabled={busy} onClick={pending ? verify : complete}>
                <span className="truncate">
                  {busy
                    ? t("actions.saving")
                    : pending
                      ? teamId
                        ? t("actions.verifyWith")
                        : t("actions.verify")
                      : t("actions.complete")}
                </span>
                <Kbd onDark className="max-md:hidden">
                  {pending ? "V" : "D"}
                </Kbd>
              </Button>
              <Button
                variant="outline"
                className={cn(action, "px-4 text-destructive hover:text-destructive")}
                disabled={busy}
                onClick={() => setRejecting(true)}
              >
                {t("actions.reject")}
                <Kbd className="max-md:hidden">X</Kbd>
              </Button>
            </>
          )}
        </div>
      )}
    </>
  );
}

// One of the fixed reasons, and for a duplicate, which nearby request it repeats.
function RejectForm({
  detail,
  reason,
  onReason,
  duplicateOf,
  onDuplicateOf,
}: {
  detail: AdminRequestDetail;
  reason: RejectReason | null;
  onReason: (reason: RejectReason) => void;
  duplicateOf: string | null;
  onDuplicateOf: (id: string) => void;
}) {
  const { t, i18n } = useTranslation("admin");
  const option =
    "grid cursor-pointer grid-cols-[18px_1fr] items-center gap-2.5 rounded-xl border border-border px-3 py-2.5 text-sm has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50";
  const radio =
    "size-[18px] appearance-none rounded-full border-[1.5px] border-input bg-card checked:border-[5px] checked:border-destructive";

  return (
    <>
      <fieldset className="grid gap-1.5">
        <legend className="mb-2 text-[13px] text-muted-foreground">{t("reject.title")}</legend>
        {REJECT_REASONS.map((code) => (
          <label
            key={code}
            className={cn(option, reason === code && "border-destructive shadow-[inset_0_0_0_1px_var(--destructive)]")}
          >
            <input
              type="radio"
              name="reject-reason"
              value={code}
              checked={reason === code}
              onChange={() => onReason(code)}
              className={radio}
            />
            {t(`reject.reasons.${code}`)}
          </label>
        ))}
      </fieldset>

      {reason === "duplicate" && (
        <fieldset className="grid gap-1.5">
          <legend className="mb-2 text-[13px] text-muted-foreground">{t("reject.duplicateOf")}</legend>
          {detail.nearby.length === 0 && (
            <p className="text-sm text-muted-foreground">{t("reject.noNearby")}</p>
          )}
          {detail.nearby.map((other) => {
            const Icon = CATEGORY_ICON[other.category];
            return (
              <label
                key={other.id}
                className={cn(option, "grid-cols-[18px_18px_1fr]", duplicateOf === other.id && "border-primary bg-[#f1f7f3]")}
              >
                <input
                  type="radio"
                  name="duplicate-of"
                  value={other.id}
                  checked={duplicateOf === other.id}
                  onChange={() => onDuplicateOf(other.id)}
                  className={cn(radio, "checked:border-primary")}
                />
                <Icon aria-hidden className="size-[18px] text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block font-medium">
                    {t("detail.nearbyItem", {
                      category: t(`request:category.${other.category}`),
                      distance: Math.round(other.distanceM),
                    })}
                  </span>
                  <span className="text-[13px] text-muted-foreground tabular-nums">
                    {other.contactName} ·{" "}
                    {new Date(other.createdAt).toLocaleTimeString(i18n.language, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
      )}

      {reason && (
        <p className="rounded-xl bg-muted px-3 py-2.5 text-[13px] text-muted-foreground">
          {t("reject.sees")}{" "}
          <span className="font-medium text-foreground">{t(`request:reason.${reason}`)}</span>
        </p>
      )}
    </>
  );
}
