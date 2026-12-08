import { NextRequest, NextResponse } from "next/server";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { authServer } from "@/lib/auth/guard";
import { canReadCatchImage } from "@/lib/db";

const files = new Files({ adapter: neon({ bucket: "public-user-catch-previews" }) });

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  const { key } = await params;
  const session = await authServer();
  if (!await canReadCatchImage(session, key, true)) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }
  const storedFile = await files.download(key);
  
  // Adjust based on what StoredFile actually exposes
  const bytes = await storedFile.arrayBuffer();
  const contentType = storedFile.contentType || "image/jpeg";

  return new NextResponse(bytes, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, no-store",
    },
  });
}

