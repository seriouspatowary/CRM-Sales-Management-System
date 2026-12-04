import { z } from "zod";

export const convertLeadSchema = z.object({

  address: z.string()
    .trim()
    .max(500)
    .optional(),

  dealName: z.string()
    .trim()
    .min(2)
    .max(150),

  dealValue: z.string()
    .regex(
      /^\d{1,12}(\.\d{1,2})?$/,
      "Invalid deal value"
    )
    .refine(
      value => Number(value) > 0,
      "Deal value must be greater than zero"
    ),

  probability: z.number()
    .min(0)
    .max(100)
    .default(10),

  expectedClosingDate: z.string()
    .date()
    .transform(value => new Date(value))
    .refine(value => {

      const today = new Date();

      today.setUTCHours(0, 0, 0, 0);

      return value >= today;

    }, "Expected closing date cannot be in the past"),

  description: z.string()
    .trim()
    .max(2000)
    .optional(),

}).strict();


export type ConvertLeadInput = z.infer<
  typeof convertLeadSchema
>;