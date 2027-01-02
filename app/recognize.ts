import type { ObjectDetector } from "@mediapipe/tasks-vision";
const shapes: Record<string, number> = {
  cup: 0,
  bottle: 0,
  vase: 0,
  "sports ball": 1,
  orange: 1,
  apple: 1,
  pizza: 2,
  clock: 2,
  book: 3,
  "cell phone": 3,
  laptop: 3,
  tv: 3,
};
let model: Promise<ObjectDetector>;
export async function recognize(image: HTMLCanvasElement) {
  const { ObjectDetector } = await import("@mediapipe/tasks-vision");
  model ??= ObjectDetector.createFromOptions(
    {
      wasmLoaderPath: "/vision/vision_wasm_internal.js",
      wasmBinaryPath: "/vision/vision_wasm_internal.wasm",
    },
    {
      baseOptions: { modelAssetPath: "/detector.tflite" },
      runningMode: "IMAGE",
      scoreThreshold: 0.35,
      maxResults: 6,
    },
  ).catch((error) => {
    model = undefined;
    throw error;
  });
  const detection = (await model)
    .detect(image)
    .detections.find((d) =>
      Object.hasOwn(shapes, d.categories[0].categoryName),
    );
  if (!detection?.boundingBox) return;
  const { originX, originY, width, height } = detection.boundingBox;
  const category = detection.categories[0];
  return {
    shape: shapes[category.categoryName],
    label: category.categoryName,
    box: [
      originX / image.width,
      originY / image.height,
      width / image.width,
      height / image.height,
    ],
  };
}
