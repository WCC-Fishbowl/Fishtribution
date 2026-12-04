// app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { authServer } from "@/lib/auth/guard";
import { z } from "zod";
import { ownsCatch, uploadCatchImage } from "@/lib/db";

const photoFiles = new Files({ adapter: neon({ bucket: "private-user-catch-photos" }) });
const previewFiles = new Files({ adapter: neon({ bucket: "public-user-catch-previews" }) });

export async function POST(req: NextRequest) {
  try {
    // 1. Auth check
    const session = await authServer();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const catchId = z.uuid().safeParse(formData.get("catchId"));
    const imageId = z.uuid().safeParse(formData.get("imageId") ?? crypto.randomUUID());
    if (!catchId.success || !imageId.success) {
      return NextResponse.json({ error: "Invalid catch or image ID" }, { status: 400 });
    }

    // 2. Validation
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "No file" }, { status: 400 });
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only images" }, { status: 400 });
    }
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File too large" }, { status: 400 });
    }

    if (!await ownsCatch(session, catchId.data)) {
      return NextResponse.json({ error: "Catch not found" }, { status: 404 });
    }

    // 3. Transform: resize to max dimension + quality control
    const buffer = Buffer.from(await file.arrayBuffer());
    const sharpInstance = sharp(buffer);
    const metadata = await sharpInstance.metadata();

    const resized = await sharpInstance
      .resize({ width: 1920, height: 1920, fit: "inside" }) // max width
      .jpeg({ quality: 85 }) // or retain original format
      .toBuffer();

    // 4. Generate key
    const key = `${createHash("sha256").update(catchId.data).update(imageId.data).update(buffer).digest("hex")}.jpg`;

    // 5. Upload primary
    await photoFiles.upload(key, resized, {
      contentType: "image/jpeg",
    });

    // 6. Generate preview
    const preview = await sharp(buffer)
      .resize({ width: 270, height: 206, fit: "cover" })
      .jpeg({ quality: 75 })
      .toBuffer();
    await previewFiles.upload(key, preview, { contentType: "image/jpeg" });

    // 7. Create DB record (Postgres/Neon)
    const result = await uploadCatchImage(session, catchId.data, key, file.size, metadata.width, metadata.height, imageId.data);

    if (!result.length) return NextResponse.json({ error: "Catch not found" }, { status: 404 });

    // 8. Return structured response
    return NextResponse.json({
      success: true,
      id: result[0].image_id,
      url: `/api/files/catch_photos/${encodeURIComponent(key)}`,
      thumbnailUrl: `/api/files/catch_previews/${encodeURIComponent(key)}`,
      width: metadata.width,
      height: metadata.height,
    });
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
