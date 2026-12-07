'use client'

import { useState, useTransition, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ChevronDoubleRightIcon,
  LockClosedIcon,
  LockOpenIcon,
} from '@heroicons/react/24/outline'
import { saveSettings } from '@/actions/settings'

type Option<T extends string> = { value: T; label: ReactNode; text: string }

function ToggleRow<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string
  options: [Option<T>, Option<T>]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
}) {
  const [first, second] = options
  const isSecond = value === second.value

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-medium text-black">{label}</span>

      {/* three fixed columns: left label | switch | right label */}
      <div className="grid grid-cols-[2.25rem_2.75rem_2.25rem] items-center gap-2 text-xs font-medium">
        <span className={`flex justify-end ${isSecond ? 'text-zinc-400' : 'text-black'}`}>
          {first.label}
        </span>

        <button
          type="button"
          role="switch"
          aria-checked={isSecond}
          aria-label={`${label}: ${isSecond ? second.text : first.text}`}
          disabled={disabled}
          onClick={() => onChange(isSecond ? first.value : second.value)}
          className="relative h-6 w-11 rounded-full bg-slate-200 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-950 disabled:opacity-50"
        >
          <span
            className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-sky-950 transition-transform ${
              isSecond ? 'translate-x-5' : ''
            }`}
          />
        </button>

        <span className={`flex justify-start ${isSecond ? 'text-black' : 'text-zinc-400'}`}>
          {second.label}
        </span>
      </div>
    </div>
  )
}

function NavCard({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-md bg-white px-6 py-3 shadow-[5px_5px_4px_0px_rgba(0,0,0,0.25)]"
    >
      <span className="text-base font-medium text-black">{children}</span>
      <ChevronDoubleRightIcon aria-hidden="true" className="size-4 text-zinc-700" />
    </Link>
  )
}

export type Settings = {
  visibility: 'private' | 'public'
  notifications: 'off' | 'on'
  lengthUnit: 'cm' | 'in'
  weightUnit: 'kg' | 'lb'
}

export default function SettingsView({ initial }: { initial: Settings }) {
  const router = useRouter()
  const [saved, setSaved] = useState<Settings>(initial) // what's stored
  const [draft, setDraft] = useState<Settings>(initial) // what the switches show
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState('')

  // true when the switches differ from what's saved
  const isDirty = (Object.keys(draft) as (keyof Settings)[]).some((k) => draft[k] !== saved[k])

  const change = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setDraft((d) => ({ ...d, [key]: value }))
    setMessage('')
  }

  const onSave = () => {
    setMessage('')
    startTransition(async () => {
      try {
        await saveSettings(draft)
        setSaved(draft)
        setMessage('Settings saved')
        router.refresh() // re-reads the stored values on the server
      } catch {
        setMessage('Could not save your settings. Your changes are still here.')
      }
    })
  }

  const onDiscard = () => {
    setDraft(saved)
    setMessage('')
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col p-4 pb-24 font-sans">
      <header className="border-b border-zinc-200 pb-2">
        <h1 className="text-center font-title text-2xl font-bold text-black">Settings</h1>
      </header>

      <div className="mx-auto mt-8 flex w-full max-w-xs flex-col gap-8">
        <NavCard href="/account/settings">Account Settings</NavCard>
        <NavCard href="/account/security">Security Settings</NavCard>

        <section className="flex flex-col gap-4 rounded-md bg-white px-5 py-5 shadow-[6px_8px_4px_0px_rgba(0,0,0,0.25)]">
          <ToggleRow
            label="Profile Visibility"
            value={draft.visibility}
            onChange={(v) => change('visibility', v)}
            disabled={isPending}
            options={[
              { value: 'private', text: 'Private', label: <LockClosedIcon aria-hidden="true" className="size-4" /> },
              { value: 'public', text: 'Public', label: <LockOpenIcon aria-hidden="true" className="size-4" /> },
            ]}
          />
          <ToggleRow
            label="Notifications"
            value={draft.notifications}
            onChange={(v) => change('notifications', v)}
            disabled={isPending}
            options={[
              { value: 'off', text: 'Off', label: 'Off' },
              { value: 'on', text: 'On', label: 'On' },
            ]}
          />
          <ToggleRow
            label="Length Unit"
            value={draft.lengthUnit}
            onChange={(v) => change('lengthUnit', v)}
            disabled={isPending}
            options={[
              { value: 'cm', text: 'Centimeters', label: 'Cm' },
              { value: 'in', text: 'Inches', label: 'In' },
            ]}
          />
          <ToggleRow
            label="Weight Unit"
            value={draft.weightUnit}
            onChange={(v) => change('weightUnit', v)}
            disabled={isPending}
            options={[
              { value: 'kg', text: 'Kilograms', label: 'Kgs' },
              { value: 'lb', text: 'Pounds', label: 'Lbs' },
            ]}
          />
        </section>

        {/* Save button: grey until something changes */}
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onSave}
            disabled={!isDirty || isPending}
            className="w-full rounded-md bg-brand-primary px-4 py-2 font-semibold text-zinc-100 hover:brightness-95 disabled:bg-slate-300 disabled:text-slate-500 disabled:hover:brightness-100"
          >
            {isPending ? 'Saving…' : 'Save'}
          </button>
          {isDirty && !isPending && (
            <button type="button" onClick={onDiscard} className="text-sm underline">
              Discard changes
            </button>
          )}
        </div>

        {message && (
          <p role="status" className="text-center text-sm">
            {message}
          </p>
        )}
      </div>
    </div>
  )
}