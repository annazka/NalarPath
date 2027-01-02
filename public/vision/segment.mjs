import { env, InferenceSession, Tensor } from "./ort.wasm.bundle.min.mjs";
env.wasm.numThreads = 1;
env.wasm.wasmPaths = {
  wasm: new URL("ort-wasm-simd-threaded.wasm", import.meta.url).href,
};
let session;
self.onmessage = async ({ data }) => {
  try {
    session ??= await InferenceSession.create("/vision/u2netp.onnx", {
      executionProviders: ["wasm"],
    });
    const size = 320 * 320;
    const input = new Float32Array(size * 3);
    const mean = [0.485, 0.456, 0.406],
      std = [0.229, 0.224, 0.225];
    for (let i = 0; i < size; i++)
      for (let c = 0; c < 3; c++)
        input[c * size + i] = (data[i * 4 + c] / 255 - mean[c]) / std[c];
    const result = await session.run({
      [session.inputNames[0]]: new Tensor("float32", input, [1, 3, 320, 320]),
    });
    const mask = result[session.outputNames[0]].data.slice();
    self.postMessage(mask, [mask.buffer]);
  } catch (error) {
    console.error(error);
    self.postMessage(null);
  }
};
