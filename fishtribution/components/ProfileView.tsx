'use client'

import Link from 'next/link'
import {
    Bars3Icon,
    MapPinIcon,
    PencilSquareIcon,
    ArrowRightStartOnRectangleIcon
} from '@heroicons/react/24/outline'
import ConfirmPopover from '@/components/ConfirmPopover'


export type Profile = {
    username: string
    email: string
    display_name: string | null
    description: string | null
    location: string | null
    avatar_url: string | null
    mostRecentCatch_key: string | null
}

export default function ProfileView({ profile }: { profile: Profile }) {
    const logout = async () => {
        window.location.replace('/auth/sign-out')
    }

    const cards = [
        { 
            id: 1, 
            image: profile.mostRecentCatch_key ? `api/files/catch_photos/${profile.mostRecentCatch_key}` : '/betta.jpg', 
            label: 'Catch History', 
            href: '/history'
        },
    ]

    return (
        <div className="mx-auto flex w-full max-w-lg flex-col p-4 pb-24 font-sans">
            {/* Header */}
            <header className="grid grid-cols-[1fr_auto_1fr] items-center justify-between">
                <div />
                <h1 className="justify-self-center font-title text-2xl font-bold text-black">My Profile</h1>
                <div className="justify-self-end">
                    <ConfirmPopover title = "Are you sure you want to log out?" confirmText='Logout' cancelText='Nevermind' description='' onConfirm={logout}>
                            <ArrowRightStartOnRectangleIcon className="h-6 w-6 text-red-500 hover:text-red-200" />
                    </ConfirmPopover>
                </div>
            </header>

            <div className="my-2 border-b border-zinc-200" />

            {/* Profile info */}
            <section className="flex items-center gap-4 p-2.5">
                <Link
                    href="/profile/edit#profile-photo"
                    aria-label="Change profile photo"
                    className="h-16 w-16 shrink-0 rounded-full border border-rose-300 p-0.5"
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={profile.avatar_url ?? '/betta.jpg'} alt="" className="h-full w-full rounded-full object-cover" />
                </Link>

                <div className="flex min-w-0 flex-col">
                    <p className="truncate font-title text-xl font-medium text-black">{profile.display_name ?? profile.username}</p>
                    <p className="truncate text-xs text-zinc-300">{profile.email}</p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-[10px] text-black">
                        <Link href="/profile/edit" className="flex items-center gap-1">
                            Edit Profile
                            <PencilSquareIcon className="h-3 w-3 text-[#FFBCA3]" />
                        </Link>
                        <p className="flex items-center gap-1">
                            <MapPinIcon className="h-4 w-4 text-sky-950" />
                            {profile.location ?? 'Location not set'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center basis-3/12 flex-col">

                </div>
            </section>
            
            {/* TODO style this */}
            <section className="flex">
                {profile.description ?? ""}
            </section>

            {/* Cards */}
            <ul className="mt-12 flex flex-col gap-8">
                {cards.map((card) => (
                    <li key={card.id}>
                        <Link
                            href={card.href}
                            className="flex h-24 overflow-hidden rounded-md shadow-[5px_5px_4px_0px_rgba(0,0,0,0.25)]"
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={card.image} alt="" className="h-24 w-32 shrink-0 object-cover" />

                            <div className="flex flex-1 items-center justify-center bg-white px-2">
                                <span className="text-center text-lg font-light text-black">{card.label}</span>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    )
}
