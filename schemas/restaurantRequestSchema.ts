import { z } from "zod";
import type { RestaurantCategory } from "@/types/restaurant";

z.config({ jitless: true });

const restaurantCategories = [
  "all",
  "korean",
  "chinese",
  "japanese",
  "western",
  "meat",
  "shabu",
  "mala",
  "chicken",
  "burger",
  "curry",
  "southeastAsian",
  "cafe",
  "bar",
] as const satisfies readonly RestaurantCategory[];

export const restaurantRequestSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  radius: z.number().int().min(100).max(5000),
  category: z.enum(restaurantCategories),
});
