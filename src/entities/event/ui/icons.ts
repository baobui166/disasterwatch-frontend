import {
  Activity,
  Flame,
  type LucideIcon,
  Mountain,
  Sun,
  Tornado,
  WavesHorizontal,
} from "lucide-react";
import type { EventType } from "../model/types";

// One icon per kind of disaster, for map markers and lists.
export const EVENT_TYPE_ICON: Record<EventType, LucideIcon> = {
  earthquake: Activity,
  cyclone: Tornado,
  flood: WavesHorizontal,
  wildfire: Flame,
  volcano: Mountain,
  drought: Sun,
};
