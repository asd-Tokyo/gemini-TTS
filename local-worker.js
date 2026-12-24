// Listening Studio local synthesis. Model downloads only; no text is uploaded.
const base=new URL('./vendor/',import.meta.url);
let kokoro=null,piper=null;
const sessions=new Map();
let active=false;
const notify=(text)=>postMessage({type:'progress',text});
const formatProgress=(p)=>{if(p&&Number.isFinite(p.progress))notify('モデル取得中 '+Math.round(p.progress)+'%');else if(p&&p.total>0)notify('モデル取得中 '+Math.round(p.loaded*100/p.total)+'%');};
async function getKokoro(){
 if(!kokoro){
  const {KokoroTTS,env}=await import('./vendor/kokoro/kokoro.web.js');
  env.wasmPaths=new URL('kokoro/',base).href;
  notify('Kokoro-82Mを読み込んでいます（初回はモデル取得）…');
  kokoro=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm',progress_callback:formatProgress});
 }
 return kokoro;
}
async function getPiper(voice){
 if(!piper)piper=await import('./vendor/piper/piper-tts-web.js');
 if(sessions.has(voice)){
  const session=sessions.get(voice);sessions.delete(voice);sessions.set(voice,session);return session;
 }
 if(sessions.size>=3){
  const oldest=sessions.keys().next().value,session=sessions.get(oldest);
  await session.dispose();sessions.delete(oldest);postMessage({type:'evicted',engine:'piper',voice:oldest});
 }
 if(!sessions.has(voice)){
  notify('Piperの音声モデルを読み込んでいます：'+voice);
  const session=await piper.TtsSession.create({voiceId:voice,progress:formatProgress,wasmPaths:{
   onnxWasm:new URL('piper/ort/',base).href,
   piperWasm:new URL('piper/phonemize/piper_phonemize.wasm',base).href,
   piperData:new URL('piper/phonemize/piper_phonemize.data',base).href
  }});
  sessions.set(voice,session);
 }
 return sessions.get(voice);
}
self.onmessage=async({data})=>{
 if(!['generate','load'].includes(data.type)||active)return;
 active=true;
 try{
  const {engine,voice,text,speed,id}=data;
  if(data.type==='load'){
   if(engine==='kokoro'){
    const model=await getKokoro();if(!Object.hasOwn(model.voices,voice))throw Error('未対応の音声モデル：'+voice);
    const url='https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/'+voice+'.bin';
    let cache;try{cache=await caches.open('kokoro-voices');}catch{}
    if(!cache||!await cache.match(url)){notify('音声モデルを取得中：'+voice);const res=await fetch(url);if(!res.ok)throw Error('音声モデル取得失敗：HTTP '+res.status);const buffer=await res.arrayBuffer();if(buffer.byteLength!==522240)throw Error('音声モデルのサイズが不正です。');if(cache)await cache.put(url,new Response(buffer));}
   }else if(engine==='piper')await getPiper(voice);else throw Error('未対応のエンジン');
   postMessage({type:'loaded',id,voice});return;
  }
  if(typeof text!=='string'||!text.trim()||text.length>2500)throw Error('1発話の長さを短くしてください。');
  if(!Number.isFinite(speed)||speed<0.4||speed>2)throw Error('速度が範囲外です。');
  let wav;
  if(engine==='kokoro'){
   const model=await getKokoro();
   notify('Kokoro：音声合成中');
   const audio=await model.generate(text,{voice,speed});
   wav=audio.toBlob();
  }else if(engine==='piper'){
   const model=await getPiper(voice);
   notify('Piper：音声合成中');
   wav=await model.predict(text,speed);
  }else throw Error('未対応のエンジン');
  const buffer=await wav.arrayBuffer();
  postMessage({type:'done',id,buffer},[buffer]);
 }catch(err){postMessage({type:'error',id:data.id,message:String(err?.message||err)});}
 finally{active=false;}
};
