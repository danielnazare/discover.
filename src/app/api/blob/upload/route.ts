import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MAX_AUDIO_BYTES = 100 * 1024 * 1024;

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith("audio/")) throw new Error("Invalid pathname");

        const supabase = await createClient();
        const { data } = await supabase.auth.getClaims();
        const userId = data?.claims.sub;
        if (!userId) throw new Error("Unauthorized");

        return {
          allowedContentTypes: [
            "audio/mpeg",
            "audio/wav",
            "audio/x-wav",
            "audio/ogg",
            "audio/flac",
            "audio/mp4",
            "audio/x-m4a",
          ],
          addRandomSuffix: true,
          maximumSizeInBytes: MAX_AUDIO_BYTES,
        };
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 400 },
    );
  }
}
