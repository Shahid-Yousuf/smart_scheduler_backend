const { z } = require('zod');

// Schema for validating slot listings queries
const getSlotsSchema = z.object({
  query: z.object({
    page: z
      .string()
      .optional()
      .default('1')
      .transform((val) => parseInt(val, 10))
      .refine((val) => val > 0, { message: 'Page must be greater than 0' }),
    limit: z
      .string()
      .optional()
      .default('10')
      .transform((val) => parseInt(val, 10))
      .refine((val) => val > 0 && val <= 100, { message: 'Limit must be between 1 and 100' }),
    startDate: z
      .string()
      .optional()
      .transform((val) => (val ? new Date(val) : undefined))
      .refine((val) => !val || !isNaN(val.getTime()), { message: 'Invalid start date format' }),
    endDate: z
      .string()
      .optional()
      .transform((val) => (val ? new Date(val) : undefined))
      .refine((val) => !val || !isNaN(val.getTime()), { message: 'Invalid end date format' }),
    status: z
      .enum(['available', 'booked'])
      .optional(),
  }),
});

module.exports = {
  getSlotsSchema,
};
