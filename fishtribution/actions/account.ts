'use server'

import { checkIfUserExists, deleteUser, deleteUserSettings, insertNewUser, insertUserSettings, saveUserProfile, unlinkCatchesFromUser } from "@/lib/db";
import { auth } from "@/lib/auth/server";
import { authServer } from "@/lib/auth/guard";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const profileSchema = z.object({ description: z.string().trim().max(500), location: z.string().trim().max(100).nullable() });

export async function handleAccountCreation() {
  const session = await authServer();
  
  if (!session?.user) {
    throw new Error("Unauthorized: No active session found.");
  }

  try {
    await insertNewUser(session, session.user.name, session.user.email);
    await insertUserSettings(session);
  } catch (error) {
    console.error("Failed to populate app tables on creation:", error);
    throw new Error("Account initialization failed.");
  }
}

export async function handleAccountDeletion() {
  const session = await authServer(true);
  if (!session) { return };

  try {
    
    await unlinkCatchesFromUser(session);
    await deleteUserSettings(session);
    await deleteUser(session);
    await auth.deleteUser();
    await auth.revokeSession(session.session);
    
    revalidatePath("/");
  } catch (error) {
    console.error("Failed to delete account data:", error);
    throw new Error("Could not complete account deletion.");
  }
  
  redirect("/");
}

export async function runOnFirstLoginCheck() {
  const session = await authServer();
  if (!session) { return };

  try {
    if (!(await checkIfUserExists(session))) {
        handleAccountCreation();
    }
  } catch (error) {
    console.error("Failed to check if account exists:", error);
    throw new Error("Could not complete account check.");
  }
}

export async function saveProfileDetails(description: string, location: string | null) {
  const session = await authServer();
  if (!session) throw new Error('Sign in to edit your profile.');
  const profile = profileSchema.parse({ description, location });
  await saveUserProfile(session, profile.description, profile.location);
  revalidatePath('/profile');
}
