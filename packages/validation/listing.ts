import { z } from "zod";

export const lostFoundInput = z.object({
  kind: z.enum(["lost", "found"]),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(4000),
  category: z.string().trim().min(1).max(60),
  location: z.string().trim().min(1).max(200),
  item_date: z.iso.date(),
});

const advertisement = lostFoundInput.omit({ kind: true, item_date: true }).extend({
  campus_id: z.uuid(),
});
export const boardingInput = advertisement.extend({
  kind: z.literal("boarding"),
  monthly_rent: z.coerce.number().positive().max(9999999999.99),
  deposit: z.coerce.number().min(0).max(9999999999.99),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  facilities: z.array(z.string().trim().min(1).max(60)).max(20),
  preferences: z.string().trim().max(500),
  available: z.boolean(),
});
export const jobInput = advertisement.extend({
  kind: z.literal("job"),
  salary: z.string().trim().min(1).max(120),
  working_hours: z.string().trim().min(1).max(120),
  work_mode: z.enum(["remote", "onsite", "hybrid"]),
  expires_at: z.iso.datetime(),
});

const phone = z.string().regex(/^[+]?[0-9]{9,15}$/);
const capacity = z.coerce.number().int().min(1).max(50000);
const price = z.coerce.number().min(0).max(9999999999.99);

export const communityListingInput = z.discriminatedUnion("kind", [
  lostFoundInput.extend({ campus_id: z.uuid(), audience: z.enum(["all","institution"]) }),
  boardingInput.extend({ contact_phone:phone, capacity, takes_key_money:z.boolean() }),
  jobInput.extend({ contact_phone:phone, capacity }),
  advertisement.extend({
    kind:z.literal("event"), audience:z.enum(["all","campus"]), event_date:z.iso.date(),
    venue:z.string().trim().min(1).max(200), price_lkr:price,
  }),
  advertisement.extend({
    kind:z.enum(["food","supplies"]), price_lkr:price, open_hours:z.string().trim().min(1).max(120),
  }),
]);
