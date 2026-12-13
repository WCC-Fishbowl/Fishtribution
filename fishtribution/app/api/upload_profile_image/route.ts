import { NextRequest, NextResponse } from "next/server";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import sharp from "sharp";
import { authServer } from "@/lib/auth/guard";
import { uploadProfileImage, getProfileImageKey } from "@/lib/db";

const photoFiles = new Files({ adapter: neon({ bucket: "public-profile-images" }) });

export async function POST(req: NextRequest) {
  console.warn("IN HANDLER")
  try {
    // 1. Auth check
    const session = await authServer(true);
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log(req)

    const formData = await req.formData();
    const file = formData.get("file") as File;

    // 2. Validation
    if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only images" }, { status: 400 });
    }
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File too large" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const sharpInstance = sharp(buffer);

    const { data: resized, info } = await sharpInstance
      .resize({ width: 200, height: 200, fit: "inside" }) // max width
      .jpeg({ quality: 85,
        mozjpeg: true
       }) // or retain original format
      .toBuffer({resolveWithObject: true});
    
    const ext = ".jpg";
    const key = `${crypto.randomUUID()}${ext}`;

    await photoFiles.upload(key, resized, {
        contentType: "image/jpeg"   
    });


    const result = await uploadProfileImage(session, key, info.size);

    return NextResponse.json({
        success: true,
        id: result[0]?.id,
        url: `/api/files/profile_images/${encodeURIComponent(key)}`
    });
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json({ error: "Failed to upload" }, { status: 500 });
  }
}