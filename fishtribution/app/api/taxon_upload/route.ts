// app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import sharp from "sharp";
import { z } from "zod";
import { authServer } from "@/lib/auth/guard";
import { canUploadTaxonImage, uploadTaxonImage } from "@/lib/db";

const photoFiles = new Files({ adapter: neon({ bucket: "public-taxon-photos" }) });
const previewFiles = new Files({ adapter: neon({ bucket: "public-taxon-previews" }) });

export async function POST(req: NextRequest) {
  try {
    // 1. Auth check
    const session = await authServer();
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const taxonId = z.uuid().safeParse(formData.get("taxonId"));
    if (!taxonId.success) return NextResponse.json({ error: "Invalid taxon" }, { status: 400 });

    // 2. Validation
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "No file" }, { status: 400 });
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only images" }, { status: 400 });
    }
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File too large" }, { status: 400 });
    }

    if (!await canUploadTaxonImage(session, taxonId.data)) {
      return NextResponse.json({ error: "Taxon upload not permitted" }, { status: 403 });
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
    const ext = ".jpg";
    const key = `${crypto.randomUUID()}${ext}`;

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
    const result = await uploadTaxonImage(session, taxonId.data, key, file.size, metadata.width, metadata.height);

    if (!result.length) return NextResponse.json({ error: "Taxon upload not permitted" }, { status: 403 });

    // 8. Return structured response
    return NextResponse.json({
      success: true,
      id: result[0].image_id,
      url: `/api/files/taxon_photos/${encodeURIComponent(key)}`,
      thumbnailUrl: `/api/files/taxon_previews/${encodeURIComponent(key)}`,
      width: metadata.width,
      height: metadata.height,
    });
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
