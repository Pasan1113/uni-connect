export const registrationRoles = ["student", "boarding_owner", "employer", "event_organizer", "shop_owner"] as const;
export type Role = typeof registrationRoles[number] | "admin";
export type ListingKind = "lost" | "found" | "boarding" | "job" | "event" | "food" | "supplies";
export type Campus = {
  id: string;
  institution_id: string;
  name: string;
  latitude: number;
  longitude: number;
};
