// SPDX-License-Identifier: GPL-3.0-or-later
// Listening Studio: Piper Plus 0.9.1 / ORT Web 1.31.1.
// Separate worker avoids mixing existing Piper/Kokoro runtime versions.
const root=new URL('../vendor/piperplus/',import.meta.url);
let runtime=null,ort=null,active=false,hfc=null;
const sessions=new Map();
let wasmModulePromise=null;
const WASM_MANIFEST={"size":60130163,"sha256":"d9454973ccd4e8e3ffe69faad4b4aa04331c94e8e0f6541904fd5e9d914494e6","parts":[{"name":"piper_plus_wasm_bg.wasm.part1","size":20000000,"sha256":"6f7d6002120effb2d4937f34c6cd28f73062d1e925e38014d7c7b1eab38b32ae"},{"name":"piper_plus_wasm_bg.wasm.part2","size":20000000,"sha256":"17579999ad10eb364de0e6bf17d67f983c72fe66cae57553e3f8f638c9196814"},{"name":"piper_plus_wasm_bg.wasm.part3","size":20000000,"sha256":"54b720ac981be3849e3d8ecc26858c3cc60f477a49e48e0fad520f728d97fe7e"},{"name":"piper_plus_wasm_bg.wasm.part4","size":130163,"sha256":"4d429ced255452f86e2b3741e242fc69c83213d067c6c52825ccf594686571e3"}]};

async function loadJapaneseWasm(){
 if(!wasmModulePromise)wasmModulePromise=(async()=>{
  const module=await import(new URL('wasm/piper_plus_wasm.js',root).href);
  const bytes=new Uint8Array(WASM_MANIFEST.size);let offset=0;
  for(const p of WASM_MANIFEST.parts){
   notify('日本語辞書・WASMを読み込み中 '+Math.round(offset*100/WASM_MANIFEST.size)+'%');
   const r=await fetch(new URL('wasm/'+p.name,root));if(!r.ok)throw Error('日本語WASM取得失敗：'+p.name+' HTTP '+r.status);
   const part=new Uint8Array(await r.arrayBuffer());if(part.length!==p.size)throw Error('日本語WASMファイルサイズ不一致：'+p.name);
   bytes.set(part,offset);offset+=part.length;
  }
  if(offset!==WASM_MANIFEST.size)throw Error('日本語WASMサイズ不一致');
  if(crypto?.subtle){const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');if(digest!==WASM_MANIFEST.sha256)throw Error('日本語WASM SHA-256不一致');}
  await module.default({module_or_path:bytes});return module;
 })().catch(e=>{wasmModulePromise=null;throw e;});
 return wasmModulePromise;
}

const VOICE='ja_JP-tsukuyomi-chan-medium';
const MODEL='https://huggingface.co/ayousanz/piper-plus-tsukuyomi-chan/resolve/93c1fb6d67c29accc9ddf52326bb4582b1b52a3d/releases/zs-v1/tsukuyomi.onnx';
const notify=text=>postMessage({type:'progress',text});
async function getModel(voice){
 const hfcVoice=voice==='ja_JP-hfc-male-medium'||voice==='ja_JP-hfc-female-medium';
 if(voice!==VOICE&&!hfcVoice)throw Error('未対応の日本語音声');
 if(sessions.has(voice))return sessions.get(voice);
 if(!ort){ort=await import(new URL('ort/ort.wasm.min.mjs',root).href);ort.env.wasm.wasmPaths=new URL('ort/',root).href;ort.env.wasm.numThreads=1;}
 if(hfcVoice){if(!hfc){const m=await import('./hfc-japanese.mjs?v=2.4.2.1');hfc=await m.createHfc({ort,wasmModule:await loadJapaneseWasm(),notify});}return hfc;}
 if(!runtime)runtime=await import(new URL('piperplus.mjs',root).href);
 const model=await runtime.PiperPlus.initialize({model:MODEL,ort,wasmLoader:loadJapaneseWasm,onProgress:p=>notify('Piper Plus：'+(p.message||p.stage||''))});
 sessions.set(voice,model);return model;
}
self.onmessage=async({data})=>{
 if(active||!['generate','load'].includes(data.type))return;
 active=true;
 try{
  const {voice,text,speed,id}=data,model=await getModel(voice);
  if(data.type==='load'){postMessage({type:'loaded',id,voice});return;}
  if(typeof text!=='string'||!text.trim()||text.length>2500||!Number.isFinite(speed)||speed<.5||speed>2)throw Error('日本語原稿または速度を確認してください。');
  if(voice.startsWith('ja_JP-hfc-')){notify('Piper HFC：日本語を合成中…');const buffer=await model.synthesize(text,{speakerId:voice==='ja_JP-hfc-male-medium'?1:0,speed});if(buffer.byteLength<=44)throw Error('日本語音声が空です。');postMessage({type:'done',id,buffer},[buffer]);return;}
  notify('Piper Plus：日本語を合成中…');
  const result=await model.synthesize(text,{language:'ja',lengthScale:(model.config?.inference?.length_scale||1)/speed,ssml:false});
  const buffer=result.toWav();if(buffer.byteLength<=44)throw Error('日本語音声が空です。');
  postMessage({type:'done',id,buffer},[buffer]);
 }catch(e){postMessage({type:'error',id:data.id,message:String(e?.message||e)});}
 finally{active=false;}
};
