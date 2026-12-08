import { Cross, Footprints, type LucideIcon, Utensils } from "lucide-react";
import type { HelpCategory } from "../model/types";

export const CATEGORY_ICON: Record<HelpCategory, LucideIcon> = {
  food: Utensils,
  evacuation: Footprints,
  medical: Cross,
};
