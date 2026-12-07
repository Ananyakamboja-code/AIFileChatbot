import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().email('A valid email is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[a-zA-Z]/, 'Password must contain a letter')
      .regex(/[0-9]/, 'Password must contain a number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().email('A valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const chatSchema = z.object({
  message: z.string().min(1, 'Message is required').max(4000),
  fileIds: z.array(z.string().uuid()).min(1, 'Select at least one file'),
  conversationId: z.string().uuid().optional(),
});

export const messageSchema = z.object({
  message: z.string().min(1, 'Message is required').max(4000),
});
