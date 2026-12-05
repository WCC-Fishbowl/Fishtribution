import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function GET(_request: Request, context: RouteContext<'/litert/[asset]'>) {
  const { asset } = await context.params;
  if (!/^litert_wasm_(?:(?:compat|jspi|threaded)_)?internal\.(?:js|wasm)$/.test(asset)) {
    return new Response(null, { status: 404 });
  }

  const data = await readFile(join(process.cwd(), 'node_modules/@litertjs/core/wasm', asset));
  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': asset.endsWith('.wasm') ? 'application/wasm' : 'text/javascript',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
