import { loadLiteRt, loadAndCompile, Tensor } from '@litertjs/core';
import type { CompiledModel } from '@litertjs/core';
import { suggestFish } from './fish-identification';

type RequestMessage = { type: 'init' } | { type: 'run'; bitmap: ImageBitmap };

const SIZE = 640;
let model: CompiledModel | null = null;

function preprocess(bitmap: ImageBitmap) {
    const canvas = new OffscreenCanvas(SIZE, SIZE);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is unavailable.');

    const scale = Math.min(SIZE / bitmap.width, SIZE / bitmap.height);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    context.fillStyle = 'rgb(114, 114, 114)';
    context.fillRect(0, 0, SIZE, SIZE);
    context.drawImage(bitmap, Math.floor((SIZE - width) / 2), Math.floor((SIZE - height) / 2), width, height);
    const { data } = context.getImageData(0, 0, SIZE, SIZE);

    const plane = SIZE * SIZE;
    const output = new Float32Array(3 * plane);
    for (let index = 0; index < plane; index++) {
        output[index] = data[index * 4] / 255;
        output[plane + index] = data[index * 4 + 1] / 255;
        output[2 * plane + index] = data[index * 4 + 2] / 255;
    }
    return output;
}

self.onmessage = async ({ data }: MessageEvent<RequestMessage>) => {
    try {
        if (data.type === 'init') {
            const runtimeUrl = new URL('/litert/', self.location.origin);
            const scope = self as typeof self & { Module?: { locateFile: (path: string) => string } };
            scope.Module = { locateFile: path => new URL(path, runtimeUrl).href };
            await loadLiteRt(runtimeUrl.href);
            model = await loadAndCompile(new URL('/models/best_int8.tflite', self.location.origin).href, { accelerator: 'wasm' });
            self.postMessage({ type: 'ready' });
            return;
        }

        let pixels: Float32Array;
        try {
            if (!model) throw new Error('Identification is unavailable.');
            pixels = preprocess(data.bitmap);
        } finally {
            data.bitmap.close();
        }
        const input = await new Tensor(pixels, [1, 3, SIZE, SIZE]).moveTo('wasm');
        try {
            const results = await model.run(input);
            try {
                const suggestion = suggestFish(results[0].toTypedArray() as Float32Array);
                self.postMessage({ type: 'result', suggestion });
            } finally {
                for (const result of results) result.delete();
            }
        } finally {
            input.delete();
        }
    } catch {
        self.postMessage({ type: 'error' });
    }
};
