import { z } from 'zod'

export const registerRequestSchema = z.object({
  username: z.string().trim().min(2).max(20),
  password: z.string().min(6).max(128),
})

export const loginRequestSchema = z.object({
  username: z.string().trim().min(2).max(20),
  password: z.string().min(1).max(128),
})

export const changePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(6).max(128),
})

export const deleteAccountRequestSchema = z.object({
  password: z.string().min(1).max(128),
})
