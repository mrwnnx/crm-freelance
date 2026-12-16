import { z } from 'zod'

import { fr } from '@/i18n/fr'

const email = z.string().trim().pipe(z.email(fr.validation.emailInvalid))
const newPassword = z.string().min(8, fr.validation.passwordMin)

export const loginSchema = z.object({
  email,
  password: z.string().min(1, fr.validation.required),
})

export const signupSchema = z.object({
  firstName: z.string().trim().min(1, fr.validation.firstNameRequired).max(60),
  email,
  password: newPassword,
})

export const forgotSchema = z.object({ email })

export const resetSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    message: fr.validation.passwordsDiffer,
  })
