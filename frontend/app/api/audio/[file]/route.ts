import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'

/* Serves wav files out of /_temp/ so the sandbox can fetch them without
   us copying every asset into /public/. Tightly scoped: only .wav, no
   path traversal, only files that actually exist in /_temp/. */

const AUDIO_DIR = path.join(process.cwd(), '_temp')

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params
  /* Next.js decodes %20 → space for us, but we still defend in depth. */
  if (file.includes('..') || file.includes('/') || file.includes('\\')) {
    return new NextResponse('Forbidden', { status: 403 })
  }
  if (!file.toLowerCase().endsWith('.wav')) {
    return new NextResponse('Unsupported media type', { status: 415 })
  }
  const filePath = path.join(AUDIO_DIR, file)
  try {
    const buf = await readFile(filePath)
    return new NextResponse(buf, {
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': String(buf.length),
        /* Sandbox-only dev tool — cache for one hour so dev refreshes
           don't re-fetch every wav. */
        'Cache-Control': 'public, max-age=3600',
      },
    })
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return new NextResponse('Not found', { status: 404 })
    }
    throw err
  }
}
