import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Number of tickets must be a whole number of at least 1' })
    .int('Number of tickets must be a whole number of at least 1')
    .min(1, 'Number of tickets must be a whole number of at least 1')
});
