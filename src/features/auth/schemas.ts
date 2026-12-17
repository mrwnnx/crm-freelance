import { z } from 'zod'

import { m, tr } from '@/i18n'

const email = z
  .string()
  .trim()
  .pipe(z.email(tr(() => m.validation.emailInvalid)))
const newPassword = z.string().min(
  8,
  tr(() => m.validation.passwordMin),
)

export const loginSchema = z.object({
  email,
  password: z.string().min(
    1,
    tr(() => m.validation.required),
  ),
})

export const signupSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(
      1,
      tr(() => m.validation.firstNameRequired),
    )
    .max(60),
  email,
  password: newPassword,
})

export const forgotSchema = z.object({ email })

export const resetSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    ...tr(() => m.validation.passwordsDiffer),
  })
