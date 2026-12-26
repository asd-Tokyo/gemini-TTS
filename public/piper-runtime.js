// Listening Studio — original application code and modifications: SPDX-License-Identifier: GPL-3.0-or-later.
// Third-party code remains subject to its original notices; see LICENSE-SCOPE.txt.
// Based on @mintplex-labs/piper-tts-web 1.0.5 (MIT). Modified by DCRG: voice-isolated sessions, speed, pinned allowlist, remote runtime paths. See licenses/NOTICE.html.
var __defProp = Object.defineProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);
var _createPiperPhonemize, _modelConfig, _ort, _ortSession, _progressCallback, _wasmPaths, _logger, _TtsSession_instances, predictChunk_fn;
const HF_BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/97f2183611472245675bc257b5849a85ad0e853e";
const HF_NEW = "https://huggingface.co/rhasspy/piper-voices/resolve/6992629d6fdfcf57cbf19cae34e747a532a390f6";
const NEW_VOICES = new Set(["en_US-joe-medium"]);
const HF_FEMALE = "https://huggingface.co/rhasspy/piper-voices/resolve/cf910fb59f1d79ab3b625a63993a108751c6c25d";
const HF_MALE = "https://huggingface.co/rhasspy/piper-voices/resolve/b9110752e0ab85cfcf6fc4606b9a08df4c5c1c25";
const baseFor = voice => voice==='en_US-hfc_female-medium' ? HF_FEMALE : voice==='en_US-hfc_male-medium' ? HF_MALE : NEW_VOICES.has(voice) ? HF_NEW : HF_BASE;
const cachePath=url=>{const file=url.split('/').at(-1);return /en_US-hfc_(female|male)-medium\.onnx(?:\.json)?$/.test(file)? url.split('/resolve/')[1].split('/')[0]+'-'+file:file;};
const ONNX_BASE = "https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/";
const WASM_BASE = "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize";
const PATH_MAP = {
  "en_US-kristin-medium": "en/en_US/kristin/medium/en_US-kristin-medium.onnx",
  "en_US-norman-medium": "en/en_US/norman/medium/en_US-norman-medium.onnx",
  "en_US-ljspeech-medium": "en/en_US/ljspeech/medium/en_US-ljspeech-medium.onnx",
  "en_US-joe-medium": "en/en_US/joe/medium/en_US-joe-medium.onnx",
  "en_US-hfc_female-medium": "en/en_US/hfc_female/medium/en_US-hfc_female-medium.onnx",
  "en_US-hfc_male-medium": "en/en_US/hfc_male/medium/en_US-hfc_male-medium.onnx"
};
async function writeBlob(url, blob) {
  if (!url.match("https://huggingface.co")) return;
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("piper-review-6992629", {
      create: true
    });
    const path = cachePath(url);
    const file = await dir.getFileHandle(path, { create: true });
    const writable = await file.createWritable();
    await writable.write(blob);
    await writable.close();
  } catch (e) {
    console.error(e);
  }
}
async function removeBlob(url) {
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("piper-review-6992629");
    const path = cachePath(url);
    const file = await dir.getFileHandle(path);
    await file.remove();
  } catch (e) {
    console.error(e);
  }
}
async function readBlob(url) {
  if (!url.match("https://huggingface.co")) return;
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("piper-review-6992629", {
      create: true
    });
    const path = cachePath(url);
    const file = await dir.getFileHandle(path);
    return await file.getFile();
  } catch (e) {
    return void 0;
  }
}
async function fetchBlob(url, callback) {
  var _a;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Model download failed: HTTP ${res.status} ${url}`);
  const reader = (_a = res.body) == null ? void 0 : _a.getReader();
  const contentLength = +(res.headers.get("Content-Length") ?? 0);
  let receivedLength = 0;
  let chunks = [];
  while (reader) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    chunks.push(value);
    receivedLength += value.length;
    callback == null ? void 0 : callback({
      url,
      total: contentLength,
      loaded: receivedLength
    });
  }
  return new Blob(chunks, { type: res.headers.get("Content-Type") ?? void 0 });
}
function pcm2wav(buffer, numChannels, sampleRate) {
  const bufferLength = buffer.length;
  const headerLength = 44;
  const view = new DataView(new ArrayBuffer(bufferLength * numChannels * 2 + headerLength));
  view.setUint32(0, 1179011410, true);
  view.setUint32(4, view.buffer.byteLength - 8, true);
  view.setUint32(8, 1163280727, true);
  view.setUint32(12, 544501094, true);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, numChannels * 2 * sampleRate, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 1635017060, true);
  view.setUint32(40, 2 * bufferLength, true);
  let p = headerLength;
  for (let i = 0; i < bufferLength; i++) {
    const v = buffer[i];
    if (v >= 1)
      view.setInt16(p, 32767, true);
    else if (v <= -1)
      view.setInt16(p, -32768, true);
    else
      view.setInt16(p, v * 32768 | 0, true);
    p += 2;
  }
  return view.buffer;
}
const DEFAULT_WASM_PATHS = {
  onnxWasm: ONNX_BASE,
  piperData: `${WASM_BASE}.data`,
  piperWasm: `${WASM_BASE}.wasm`
};
const _TtsSession = class _TtsSession {
  constructor({
    voiceId,
    progress,
    logger,
    wasmPaths
  }) {
    __privateAdd(this, _TtsSession_instances);
    __publicField(this, "ready", false);
    __publicField(this, "voiceId", "en_US-hfc_female-medium");
    __publicField(this, "waitReady", false);
    __privateAdd(this, _createPiperPhonemize);
    __privateAdd(this, _modelConfig);
    __privateAdd(this, _ort);
    __privateAdd(this, _ortSession);
    __privateAdd(this, _progressCallback);
    __privateAdd(this, _wasmPaths, DEFAULT_WASM_PATHS);
    // @ts-ignore-next-line
    __privateAdd(this, _logger);
    var _a;
    logger == null ? void 0 : logger("New session");
    __privateSet(this, _logger, logger);
    this.voiceId = voiceId;
    __privateSet(this, _progressCallback, progress);
    __privateSet(this, _wasmPaths, wasmPaths ?? DEFAULT_WASM_PATHS);
    this.waitReady = this.init();
    (_a = __privateGet(this, _logger)) == null ? void 0 : _a.call(this, `Loaded WASMPaths at: ${JSON.stringify(__privateGet(this, _wasmPaths))}`);
    // Listening Studio: a separate model session per voice.
    return this;
  }
  static async create(options) {
    const session = new _TtsSession(options);
    await session.waitReady;
    return session;
  }
  async init() {
    var _a, _b;
    const { createPiperPhonemize } = await import("https://cdn.jsdelivr.net/npm/@mintplex-labs/piper-tts-web@1.0.5/dist/piper-o91UDS6e.js");
    __privateSet(this, _createPiperPhonemize, createPiperPhonemize);
    const ortModule = await import("./ort-piper.mjs");
    const ort = ortModule.default || ortModule;
    __privateSet(this, _ort, ort);
    (_b = __privateGet(this, _logger)) == null ? void 0 : _b.call(
      this,
      `piper-tts-web@1.0.5: onnxruntime-web loaded (env: ${!!ort.env}, wasm: ${!!((_a = ort.env) == null ? void 0 : _a.wasm)})`
    );
    if (ort.env) {
      if ("allowLocalModels" in ort.env) ort.env.allowLocalModels = false;
      if (ort.env.wasm) {
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.wasmPaths = __privateGet(this, _wasmPaths).onnxWasm;
      }
    }
    const path = PATH_MAP[this.voiceId];
    const base = baseFor(this.voiceId);
    const modelConfigBlob = await getBlob(`${base}/${path}.json`);
    __privateSet(this, _modelConfig, JSON.parse(await modelConfigBlob.text()));
    const modelBlob = await getBlob(
      `${base}/${path}`,
      __privateGet(this, _progressCallback)
    );
    __privateSet(this, _ortSession, await ort.InferenceSession.create(
      await modelBlob.arrayBuffer(),
      { executionProviders: ["wasm"] }
    ));
  }
  async dispose() {
    await this.waitReady;
    await __privateGet(this, _ortSession).release();
  }
  async predict(text, speed = 1) {
    var _a, _b, _c, _d, _e;
    await this.waitReady;
    const sampleRate = __privateGet(this, _modelConfig).audio.sample_rate;
    const chunks = splitIntoChunks(text);
    if (chunks.length === 0) throw new Error("No text to predict on.");
    if (chunks.length > 1)
      (_a = __privateGet(this, _logger)) == null ? void 0 : _a.call(this, `Long text - splitting into ${chunks.length} chunks for inference.`);
    const pcms = [];
    for (let i = 0; i < chunks.length; i++) {
      if (chunks.length > 1) {
        (_b = __privateGet(this, _logger)) == null ? void 0 : _b.call(
          this,
          `TTS inference: chunk ${i + 1}/${chunks.length} (${chunks[i].length} chars)...`
        );
        (_c = __privateGet(this, _progressCallback)) == null ? void 0 : _c.call(this, {
          url: INFERENCE_PROGRESS_URL,
          loaded: i,
          total: chunks.length
        });
      }
      pcms.push(await __privateMethod(this, _TtsSession_instances, predictChunk_fn).call(this, chunks[i], speed));
    }
    if (chunks.length > 1) {
      (_d = __privateGet(this, _logger)) == null ? void 0 : _d.call(this, "TTS inference: all chunks complete.");
      (_e = __privateGet(this, _progressCallback)) == null ? void 0 : _e.call(this, {
        url: INFERENCE_PROGRESS_URL,
        loaded: chunks.length,
        total: chunks.length
      });
    }
    const totalLength = pcms.reduce((sum, pcm) => sum + pcm.length, 0);
    const merged = new Float32Array(totalLength);
    let offset = 0;
    for (const pcm of pcms) {
      merged.set(pcm, offset);
      offset += pcm.length;
    }
    return new Blob([pcm2wav(merged, 1, sampleRate)], {
      type: "audio/x-wav"
    });
  }
};
_createPiperPhonemize = new WeakMap();
_modelConfig = new WeakMap();
_ort = new WeakMap();
_ortSession = new WeakMap();
_progressCallback = new WeakMap();
_wasmPaths = new WeakMap();
_logger = new WeakMap();
_TtsSession_instances = new WeakSet();
predictChunk_fn = async function(text, speed) {
  const input = JSON.stringify([{ text: text.trim() }]);
  const phonemeIds = await new Promise((resolve, reject) => {
    (async () => {
    const module = await __privateGet(this, _createPiperPhonemize).call(this, {
      print: (data) => {
        const raw=JSON.parse(data),cfg=__privateGet(this,_modelConfig);
        if(!cfg.vowel_clusters?.length){resolve(raw.phoneme_ids);return;}
        if(!Array.isArray(raw.phonemes))throw Error('Missing phoneme strings');
        const tokens=raw.phonemes, clusters=cfg.vowel_clusters, map=cfg.phoneme_id_map, ids=[...map['^'],...map['_']];
        for(let i=0;i<tokens.length;){
          const cluster=clusters.find(c=>c.every((v,j)=>tokens[i+j]===v));
          const symbol=cluster?cluster.join(''):tokens[i];i+=cluster?.length||1;
          if(map[symbol])ids.push(...map[symbol],...map['_']);
          else if(symbol!=='\u200d')console.log('UNMAPPED',symbol);
        }
        ids.push(...map['$']);
        resolve(ids);
      },
      printErr: (message) => {
        reject(new Error(message));
      },
      locateFile: (url) => {
        if (url.endsWith(".wasm")) return __privateGet(this, _wasmPaths).piperWasm;
        if (url.endsWith(".data")) return __privateGet(this, _wasmPaths).piperData;
        return url;
      }
    });
    module.callMain([
      "-l",
      __privateGet(this, _modelConfig).espeak.voice,
      "--input",
      input,
      "--espeak_data",
      "/espeak-ng-data"
    ]);
    })().catch(reject);
  });
  const speakerId = 0;
  const noiseScale = __privateGet(this, _modelConfig).inference.noise_scale;
  const lengthScale = __privateGet(this, _modelConfig).inference.length_scale / Math.max(0.5, Math.min(2.0, speed));
  const noiseW = __privateGet(this, _modelConfig).inference.noise_w;
  const session = __privateGet(this, _ortSession);
  const feeds = {
    input: new (__privateGet(this, _ort)).Tensor("int64", phonemeIds, [1, phonemeIds.length]),
    input_lengths: new (__privateGet(this, _ort)).Tensor("int64", [phonemeIds.length]),
    scales: new (__privateGet(this, _ort)).Tensor("float32", [
      noiseScale,
      lengthScale,
      noiseW
    ])
  };
  if (Object.keys(__privateGet(this, _modelConfig).speaker_id_map).length) {
    Object.assign(feeds, {
      sid: new (__privateGet(this, _ort)).Tensor("int64", [speakerId])
    });
  }
  const {
    output: { data: pcm }
  } = await session.run(feeds);
  return pcm;
};
__publicField(_TtsSession, "WASM_LOCATIONS", DEFAULT_WASM_PATHS);
__publicField(_TtsSession, "_instance", null);
let TtsSession = _TtsSession;
const INFERENCE_PROGRESS_URL = "tts://inference-progress";
const MAX_CHUNK_LENGTH = 400;
function splitIntoChunks(text, maxLength = MAX_CHUNK_LENGTH) {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxLength) return [trimmed];
  const sentences = trimmed.match(/[^.!?…\n]+[.!?…]*\s*/g) ?? [trimmed];
  const chunks = [];
  let current = "";
  const pushCurrent = () => {
    const c = current.trim();
    if (c) chunks.push(c);
    current = "";
  };
  for (const sentence of sentences) {
    if ((current + sentence).length > maxLength) pushCurrent();
    if (sentence.length > maxLength) {
      let piece = "";
      for (const word of sentence.split(/\s+/)) {
        if ((piece + " " + word).trim().length > maxLength) {
          const p = piece.trim();
          if (p) chunks.push(p);
          piece = word;
        } else {
          piece = piece ? `${piece} ${word}` : word;
        }
      }
      current = piece;
    } else {
      current += sentence;
    }
  }
  pushCurrent();
  return chunks;
}
async function predict(config, callback) {
  const session = new TtsSession({
    voiceId: config.voiceId,
    progress: callback
  });
  return session.predict(config.text);
}
async function getBlob(url, callback) {
  let blob = await readBlob(url);
  if (!blob) {
    blob = await fetchBlob(url, callback);
    await writeBlob(url, blob);
  }
  return blob;
}
async function download(voiceId, callback) {
  const path = PATH_MAP[voiceId];
  const base=baseFor(voiceId);
  const urls = [`${base}/${path}`, `${base}/${path}.json`];
  await Promise.all(urls.map(async (url) => {
    writeBlob(url, await fetchBlob(url, url.endsWith(".onnx") ? callback : void 0));
  }));
}
async function remove(voiceId) {
  const path = PATH_MAP[voiceId];
  const base=baseFor(voiceId);
  const urls = [`${base}/${path}`, `${base}/${path}.json`];
  await Promise.all(urls.map((url) => removeBlob(url)));
}
async function stored() {
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle("piper-review-6992629", {
    create: true
  });
  const result = [];
  for await (const name of dir.keys()) {
    const key=Object.keys(PATH_MAP).find(v=>name===cachePath(`${baseFor(v)}/${PATH_MAP[v]}`));
    if(key)result.push(key);
  }
  return result;
}
async function flush() {
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("piper-review-6992629");
    await dir.remove({ recursive: true });
  } catch (e) {
    console.error(e);
  }
}
async function voices(){return Object.keys(PATH_MAP).map(voiceId=>({voiceId}));}
export {
  HF_BASE,
  INFERENCE_PROGRESS_URL,
  ONNX_BASE,
  PATH_MAP,
  TtsSession,
  WASM_BASE,
  download,
  flush,
  predict,
  remove,
  stored,
  voices
};
