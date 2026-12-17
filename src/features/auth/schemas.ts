import { z } from 'zod'

import { texts } from '@/i18n'

// Messages en fonctions : lus à la validation, dans la langue active.
const email = z
  .string()
  .trim()
  .pipe(z.email({ error: () => texts.validation.emailInvalid }))
const newPassword = z.string().min(8, { error: () => texts.validation.passwordMin })

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: () => texts.validation.required }),
})

export const signupSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, { error: () => texts.validation.firstNameRequired })
    .max(60),
  email,
  password: newPassword,
})

export const forgotSchema = z.object({ email })

export const resetSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    error: () => texts.validation.passwordsDiffer,
  })
