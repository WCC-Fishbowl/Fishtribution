'use server'

import { saveUserSettings, provisionUser } from '@/lib/db'
import { authServer } from '@/lib/auth/guard'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const settingsSchema = z.object({
  visibility: z.enum(['private', 'public']),
  notifications: z.enum(['on', 'off']),
  lengthUnit: z.enum(['in', 'cm']),
  weightUnit: z.enum(['lb', 'kg']),
})

export type SettingsInput = z.infer<typeof settingsSchema>

// How each choice is stored in user_settings. Change these to the real allowed values.
const DB_VISIBILITY = { private: 'private', public: 'public' } as const
const DB_LENGTH = { in: 'in', cm: 'cm' } as const
const DB_WEIGHT = { lb: 'lb', kg: 'kg' } as const

export async function saveSettings(raw: unknown) {
  const session = await authServer()
  if (!session) throw new Error('Sign in to change your settings.')
  const settings = settingsSchema.parse(raw)
  await provisionUser(session)
  await saveUserSettings(session, {
    profile_visibility: DB_VISIBILITY[settings.visibility],
    notifications_enabled: settings.notifications === 'on',
    preferred_length_unit: DB_LENGTH[settings.lengthUnit],
    preferred_weight_unit: DB_WEIGHT[settings.weightUnit],
  })
  revalidatePath('/settings')
}