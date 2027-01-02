// A voice that runs on the visitor's own computer, for when Google's free one has run out for the day. Nothing is sent anywhere and it can't run out.
// Phonon 31M by Gradium (Apache 2.0). The big file comes from Hugging Face and the browser keeps it, so it loads once.
const WEIGHTS = 'https://huggingface.co/gradium/phonon-31m-en/resolve/a924866d9e6e2ad91fc3c797d3ef28587f021026/model.q8.gguf', HERE = '/media/voice/';
/** It's a 65 MB download, so phones and metered connections do without it. */
export const canOwn = () => matchMedia('(hover: hover) and (pointer: fine)').matches && !navigator.connection?.saveData && (navigator.deviceMemory || 8) >= 4 && typeof WebAssembly === 'object';
let tts = null;
/** Starts the download. part is how much of it is here, 0 to 1. */
export const load = (part = () => {}) => (tts ??= (async () => {
  const { PhononTTS } = await import('./phonon/index.js'), wasm = '/js/phonon/wasm/phonon_tts_simd_bg.wasm';
  return PhononTTS.load({ lang: 'en', quant: 'q8', wasmUrl: wasm, simdWasmUrl: wasm, model: { weights: { q8: WEIGHTS }, tokenizer: `${HERE}tokenizer-1.json`, config: `${HERE}config-1.json`, voices: { me: `${HERE}voice-1.safetensors` }, defaultVoice: 'me' }, onProgress: ({ file, loaded, total }) => { if (file === 'weights' && total) part(loaded / total); } });
})().catch((e) => { tts = null; throw e; }));
/** The words as a WAV. */
export const speak = async (text) => (await (await load()).synthWav(text)).arrayBuffer();
