import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  // bcrypt only looks at the first 72 bytes, so anything longer would be silently cut off.
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((v) => Buffer.byteLength(v) <= 72, 'Password must be at most 72 bytes'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
