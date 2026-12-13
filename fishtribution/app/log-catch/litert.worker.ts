// app/litert.worker.ts
import { FishTaxon } from '@/types/FishTaxon';
import { loadLiteRt, loadAndCompile, Tensor, topK } from '@litertjs/core';
import type { CompiledModel } from '@litertjs/core';
import '@litertjs/wasm-utils'

type InMsg =
  | { type: 'init'; modelUrl: string }
  | { type: 'run'; id: number; bitmap: ImageBitmap };

const SIZE = 640; // must match your model's input; check model.getInputDetails()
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

function isIOS() : boolean {
  return /iPad|iPod|iPhone/.test(navigator.userAgent);
}

self.onmessage = async (e: MessageEvent<InMsg>) => {
  const msg = e.data;
  try {
    if (msg.type === 'init') {
      const litertWasmURL = isIOS() ? 'litert/litert_wasm_compat_internal.js' : 'litert/litert_wasm_internal.js';
      await loadLiteRt(new URL(litertWasmURL, self.location.origin).href);
      console.warn("load ok")
      model = await loadAndCompile(msg.modelUrl, { accelerator: 'wasm' });
      self.postMessage({ type: 'ready' });
      return;
    }

    if (msg.type === 'run' && model) {
      const input = new Tensor(preprocess(msg.bitmap), [1, 3, SIZE, SIZE]);

      const gpuInput = await input.moveTo('wasm'); // consumes `input`

      const results = await model.run(gpuInput);
      gpuInput.delete();

      const cpuOut = await results[0].moveTo('wasm');
      const output = cpuOut.toTypedArray(); // copy out before freeing
      cpuOut.delete();

      for (let i = 0; i < 5; i++) {
        const j = 6*i;
        console.log("Result #", i+1, ": Class: ", output[j+5], " Confidence: ", output[j+4])
      }

      // Find top result (handles edge case of all results being ≤ 0.1)
      let maxProb = -Infinity;
      let topClassId = -1;
      for (let i = 0; i < 5; i++) {
        const j = 6*i;
        if (Number(output[j+4]) > maxProb) {
          maxProb = Number(output[j+4]);
          topClassId = Number(output[j+5]);
        }
      }

      // Only send result if we found a valid class ID and it's above 0.1 threshold
      if (topClassId >= 0 && topClassId < 22 && maxProb > 0.05) {
        for (const t of results.slice(1)) t.delete();

        self.postMessage(
          { 
            type: 'result', 
            id: msg.id, 
            output: topClassId,
            probability: maxProb
          }
        );
      } else {
        // Model returned no valid predictions — send error
        console.log("No valid AI prediction found (top confidence:", maxProb, ", class ID:", topClassId, ")");
        
        for (const t of results.slice(1)) t.delete();

        self.postMessage(
          { 
            type: 'error', 
            id: msg.id, 
            message: 'AI could not identify a fish with sufficient confidence'
          }
        );
      }
    }
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err) });
  }
};