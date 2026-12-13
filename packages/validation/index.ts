import { z } from "zod";
import { registrationRoles } from "@uc/types";

export const registrationRole = z.enum(registrationRoles);
export const publicSettings = z.object({
  url: z.url().refine(value => /^https?:\/\//.test(value)),
  key: z.string().regex(/^sb_publishable_[A-Za-z0-9_-]+$/),
});
export { communityListingInput, boardingInput, jobInput, lostFoundInput } from "./listing";
