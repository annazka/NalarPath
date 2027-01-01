// The only module importing WebLLM. It starts after the user accepts the download.
import { MLCEngine } from "@mlc-ai/web-llm";

const MATERIAL_TOKENS = 1500;
const scope = self as unknown as {
  onmessage: (event: MessageEvent) => void;
  postMessage: (data: unknown) => void;
};
let queue = Promise.resolve();
const cancelled = new Set<number>();
let current = 0;
const engine = new MLCEngine({
  logLevel: "SILENT",
  initProgressCallback: (p) =>
    scope.postMessage({ id: current, progress: p.progress }),
});

async function handle(data) {
  if (data.type === "load") {
    await engine.reload(data.model);
    return {};
  }
  let material: string = data.material;
  while ((await engine.tokenize(material)).length > MATERIAL_TOKENS)
    material = material.slice(0, Math.floor(material.length * 0.8));
  if (cancelled.has(data.id)) return {};
  const reply = await engine.chat.completions.create({
    messages: [
      { role: "system", content: data.system },
      {
        role: "user",
        content: `${data.request}\n\n<materi>\n${material}\n</materi>`,
      },
    ],
    temperature: data.temperature,
    top_p: 0.9,
    max_tokens: data.maxTokens,
    response_format: { type: "json_object", schema: data.schema },
  });
  return { text: reply.choices[0]?.message.content || "" };
}

scope.onmessage = ({ data }) => {
  if (data.type === "interrupt") {
    cancelled.add(data.id);
    if (current === data.id) engine.interruptGenerate();
    return;
  }
  queue = queue.then(async () => {
    if (cancelled.has(data.id)) return;
    current = data.id;
    try {
      scope.postMessage({ id: data.id, done: await handle(data) });
    } catch (error) {
      scope.postMessage({
        id: data.id,
        error: String(error?.message || error),
      });
    }
    cancelled.delete(data.id);
    current = 0;
  });
};
