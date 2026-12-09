import type { ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Minus, Plus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CATEGORY_ICON, HELP_CATEGORIES } from "@/entities/help-request";
import { type Team, TEAM_CAPACITY, TEAM_RADIUS_KM } from "@/entities/team";
import { LIMITS } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { Button, FormField, Switch } from "@/shared/ui";
import { type TeamFormInput, teamSchema, type TeamFormValues } from "../model/schema";
import { useSaveTeam } from "../model/useSaveTeam";

type LatLng = { lat: number; lng: number };

// The radius slider is logarithmic: half a kilometre to 200 km on one track,
// fine steps for a ward, coarse ones for a province.
const STEPS = 100;
const { min, max } = TEAM_RADIUS_KM;
const toKm = (step: number) => {
  const km = min * (max / min) ** (step / STEPS);
  return km < 10 ? Math.round(km * 2) / 2 : Math.round(km);
};
const toStep = (km: number) => Math.round((STEPS * Math.log(km / min)) / Math.log(max / min));

interface Props {
  // The team to edit; none for a new one.
  team?: Team;
  // Where a new team's base starts.
  defaultBase: LatLng;
  // The map for the base and its circle, drawn by the page.
  renderPlace: (place: { base: LatLng; radiusKm: number; onBase: (base: LatLng) => void }) => ReactNode;
  onSaved: (team: Team) => void;
  onCancel: () => void;
  className?: string;
}

// React Hook Form marks a changed array or object field by its parts.
const isDirty = (mark: unknown): boolean =>
  mark === true || (typeof mark === "object" && mark !== null && Object.values(mark).some(isDirty));

// A relief team: who leads it, where it is based and how far it goes, what
// it can help with, and how many requests it takes at once. The system picks
// teams for requests from these (admin-dashboard-flow 5.6).
export function TeamForm({ team, defaultBase, renderPlace, onSaved, onCancel, className }: Props) {
  const { t, i18n } = useTranslation("admin");
  const save = useSaveTeam();
  const km = (value: number) => value.toLocaleString(i18n.language);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, dirtyFields },
  } = useForm<TeamFormInput, unknown, TeamFormValues>({
    resolver: zodResolver(teamSchema),
    defaultValues: team
      ? {
          name: team.name,
          leaderPhone: team.leaderPhone,
          categories: team.categories,
          base: team.base,
          radiusKm: team.radiusKm,
          capacity: team.capacity,
          active: team.active,
        }
      : {
          name: "",
          leaderPhone: "",
          categories: [...HELP_CATEGORIES],
          base: defaultBase,
          radiusKm: 5,
          capacity: 5,
          active: true,
        },
  });
  const message = (key?: string) => (key ? t(key) : undefined);

  // An edit sends only the fields changed here, so it never puts back what
  // changed elsewhere meanwhile (the switch in the table, another admin).
  const submit = handleSubmit((values) => {
    const body = team
      ? Object.fromEntries(Object.entries(values).filter(([key]) => isDirty(dirtyFields[key as keyof TeamFormValues])))
      : values;
    if (team && Object.keys(body).length === 0) return onSaved(team);
    save.mutate(
      { id: team?.id, body },
      {
        onSuccess: ({ team: saved }) => {
          toast(t(team ? "teams.form.saved" : "teams.form.added", { name: saved.name }));
          onSaved(saved);
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  });

  return (
    <form noValidate onSubmit={submit} className={cn("flex min-h-0 flex-col", className)}>
      <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
        <h2 className="text-xl font-semibold tracking-tight">{team ? team.name : t("teams.form.newTitle")}</h2>

        <FormField
          id="team-name"
          label={t("teams.form.name")}
          maxLength={LIMITS.TEAM_NAME}
          className="rounded-xl bg-card"
          error={message(errors.name?.message)}
          {...register("name")}
        />
        <FormField
          id="team-phone"
          label={t("teams.form.phone")}
          type="tel"
          inputMode="tel"
          maxLength={LIMITS.PHONE}
          className="rounded-xl bg-card"
          error={message(errors.leaderPhone?.message)}
          {...register("leaderPhone")}
        />

        <Controller
          control={control}
          name="radiusKm"
          render={({ field: radius }) => (
            <div className="grid gap-2">
              <p className="text-sm font-medium">{t("teams.form.place")}</p>
              <Controller
                control={control}
                name="base"
                render={({ field: base }) => (
                  <>{renderPlace({ base: base.value, radiusKm: radius.value, onBase: base.onChange })}</>
                )}
              />
              <p className="text-[13px] text-muted-foreground">{t("teams.form.placeHint")}</p>
              <label htmlFor="team-radius" className="mt-1 text-sm tabular-nums">
                {t("teams.form.radius", { km: km(radius.value) })}
              </label>
              <input
                id="team-radius"
                type="range"
                min={0}
                max={STEPS}
                value={toStep(radius.value)}
                aria-valuetext={t("teams.km", { km: km(radius.value) })}
                onChange={(event) => radius.onChange(toKm(Number(event.target.value)))}
                className="w-full accent-primary"
              />
            </div>
          )}
        />

        <Controller
          control={control}
          name="categories"
          render={({ field }) => (
            <fieldset className="grid gap-2" aria-describedby={errors.categories ? "team-needs-error" : undefined}>
              <legend className="mb-2 text-sm font-medium">{t("teams.form.needs")}</legend>
              <div className="flex flex-wrap gap-2">
                {HELP_CATEGORIES.map((category) => {
                  const Icon = CATEGORY_ICON[category];
                  const on = field.value.includes(category);
                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        field.onChange(
                          on
                            ? field.value.filter((c) => c !== category)
                            : HELP_CATEGORIES.filter((c) => c === category || field.value.includes(c)),
                        )
                      }
                      className={cn(
                        "flex h-10 items-center gap-2 rounded-xl border px-3 text-sm outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                        on
                          ? "border-primary bg-[#f1f7f3] font-medium text-primary"
                          : "border-input bg-card text-foreground",
                      )}
                    >
                      <Icon aria-hidden className="size-4" />
                      {t(`request:category.${category}`)}
                    </button>
                  );
                })}
              </div>
              {errors.categories && (
                <p id="team-needs-error" className="text-sm text-destructive">
                  {message(errors.categories.message)}
                </p>
              )}
            </fieldset>
          )}
        />

        <Controller
          control={control}
          name="capacity"
          render={({ field }) => (
            <div className="flex items-center justify-between gap-4">
              <span id="team-capacity" className="text-sm font-medium">
                {t("teams.form.capacity")}
              </span>
              <div role="group" aria-labelledby="team-capacity" className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10 rounded-xl"
                  aria-label={t("teams.form.fewer")}
                  disabled={field.value <= TEAM_CAPACITY.min}
                  onClick={() => field.onChange(field.value - 1)}
                >
                  <Minus aria-hidden className="size-4" />
                </Button>
                <output aria-live="polite" className="w-10 text-center text-base font-medium tabular-nums">
                  {field.value}
                </output>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10 rounded-xl"
                  aria-label={t("teams.form.more")}
                  disabled={field.value >= TEAM_CAPACITY.max}
                  onClick={() => field.onChange(field.value + 1)}
                >
                  <Plus aria-hidden className="size-4" />
                </Button>
              </div>
            </div>
          )}
        />

        <Controller
          control={control}
          name="active"
          render={({ field }) => (
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="team-active" className="text-sm font-medium">
                {t("teams.form.active")}
              </label>
              <Switch id="team-active" checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
      </div>

      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] gap-2 border-t border-border bg-card px-4 py-3 md:px-6 md:py-4">
        <Button type="submit" className="h-11 rounded-xl text-sm font-semibold" disabled={save.isPending}>
          {save.isPending ? t("teams.form.saving") : t("teams.form.save")}
        </Button>
        <Button type="button" variant="outline" className="h-11 rounded-xl px-4 text-sm" onClick={onCancel}>
          {t("teams.form.cancel")}
        </Button>
      </div>
    </form>
  );
}
