// app/litert.worker.ts
import { loadLiteRt, loadAndCompile, Tensor } from '@litertjs/core';
import type { CompiledModel } from '@litertjs/core';
import '@litertjs/wasm-utils'

type InMsg =
  | { type: 'init'; modelUrl: string }
  | { type: 'run'; id: number; bitmap: ImageBitmap };

const SIZE = 224; // must match your model's input; check model.getInputDetails()
let model: CompiledModel | null = null;

// RGBA bytes -> planar float32 (NCHW, 0..1). Add mean/std here if your model needs it.
function preprocess(bitmap: ImageBitmap): Float32Array {
  const canvas = new OffscreenCanvas(SIZE, SIZE);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, SIZE, SIZE); // resizes
  bitmap.close();
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);

  const plane = SIZE * SIZE;
  const out = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    out[i]             = data[i * 4]     / 255; // R plane
    out[plane + i]     = data[i * 4 + 1] / 255; // G plane
    out[2 * plane + i] = data[i * 4 + 2] / 255; // B plane
  }
  return out;
}

self.onmessage = async (e: MessageEvent<InMsg>) => {
  const msg = e.data;
  try {
    if (msg.type === 'init') {
      await loadLiteRt(new URL('litert/litert_wasm_internal.js', self.location.origin).href);
      console.warn("load ok")
      model = await loadAndCompile(msg.modelUrl, { accelerator: 'wasm' });
      self.postMessage({ type: 'ready' });
      return;
    }

    if (msg.type === 'run' && model) {
      console.warn("Running")
      const input = new Tensor(preprocess(msg.bitmap), [1, 3, SIZE, SIZE]);
      const gpuInput = await input.moveTo('wasm'); // consumes `input`

      const results = await model.run(gpuInput);
      gpuInput.delete();

      const cpuOut = await results[0].moveTo('wasm');
      const output = cpuOut.toTypedArray().slice(); // copy out before freeing
      cpuOut.delete();
      for (const t of results.slice(1)) t.delete();

      self.postMessage(
        { type: 'result', id: msg.id, output },
        { transfer: [output.buffer] }
      );
    }
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err) });
  }
};