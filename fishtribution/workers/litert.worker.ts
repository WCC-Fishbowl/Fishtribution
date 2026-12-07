// app/litert.worker.ts
import { loadLiteRt, loadAndCompile, Tensor } from '@litertjs/core';
import type { CompiledModel } from '@litertjs/core';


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
      model = await loadAndCompile(msg.modelUrl, { accelerator: 'webgpu' });
      self.postMessage({ type: 'ready' });
      return;
    }

    if (msg.type === 'run' && model) {
      const input = new Tensor(preprocess(msg.bitmap), [1, 3, SIZE, SIZE]);
      const gpuInput = await input.moveTo('webgpu'); // consumes `input`

      const results = await model.run(gpuInput);
      gpuInput.delete();

      const cpuOut = await results[0].moveTo('wasm');
      const typedArr = cpuOut.toTypedArray();
      let output: number[] = [];
      if (typedArr.byteLength > 0) {
        if (typedArr instanceof BigInt64Array || typedArr instanceof BigUint64Array) {
          output = Array.from(typedArr, (v) => Number(v));
        } else {
          output = Array.from(typedArr);
        }
      }
      cpuOut.delete();
      for (const t of results.slice(1)) t.delete();

      // Interpret output as class logits, apply softmax to get probabilities
      const numClasses = output.length;
      if (numClasses === 0) {
        self.postMessage({ type: 'result', id: msg.id, output: [] });
        return;
      }

      const expValues: number[] = [];
      let maxVal = -Infinity;
      for (let i = 0; i < numClasses; i++) {
        if (output[i] > maxVal) maxVal = output[i];
      }
      
      for (let i = 0; i < numClasses; i++) {
        expValues.push(Math.exp(output[i] - maxVal));
      }
      const sum = expValues.reduce((a, b) => a + b, 0);
      const probabilities: number[] = [];
      for (let i = 0; i < numClasses; i++) {
        probabilities.push(expValues[i] / sum);
      }

      // Filter classes with confidence > 0.1
      const filteredResults: Array<{classId: number, probability: number}> = [];
      for (let i = 0; i < numClasses; i++) {
        if (probabilities[i] > 0.1) {
          filteredResults.push({ classId: i, probability: probabilities[i] });
        }
      }

      const transfer: Transferable[] =
        typedArr.buffer.byteLength > 0 ? [typedArr.buffer] : [];

      self.postMessage(
        { type: 'result', id: msg.id, output: filteredResults },
        { transfer }
      );
    }
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err) });
  }
};
