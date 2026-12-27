// Listening Studio integration adapter, shared by student and public versions. ZEN-TTS upstream v1.4.0 is unmodified.
// Audio synthesis: ZEN-TTS (https://zenryokukikai.com).
import { ZenTts, ztmUrl, wavBlob, SAMPLE_RATE, SPEED_MIN, SPEED_MAX, type VoiceId } from './src/index.ts';
const root='https://raw.githubusercontent.com/zenryokukikai/zen-tts/16b12ff6a3eec71ab0bcc7054b5901f5ff3b25cc/';
const voices = new Set(['marine','hashiro','kai','kikka']);
const models = new Map<string,ZenTts>();
let active=false;
const EMOTIONS=['neutral','happy','sad','angry','apologetic'] as const;
type EmotionWeights = Record<(typeof EMOTIONS)[number],number>;
function validateEmotion(value:unknown):EmotionWeights {
 if(value===undefined)return {neutral:100,happy:0,sad:0,angry:0,apologetic:0};
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('ZEN-TTS感情配合の形式が不正です。');
 const obj=value as Record<string,unknown>;
 if(Object.keys(obj).some(k=>!EMOTIONS.includes(k as (typeof EMOTIONS)[number])))throw Error('未対応のZEN-TTS感情です。');
 const result={} as EmotionWeights;let total=0;
 for(const k of EMOTIONS){const n=Object.prototype.hasOwnProperty.call(obj,k)?obj[k]:0;if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>100)throw Error('ZEN-TTS感情の割合は0～100で指定してください。');result[k]=n;total+=n;}
 if(total<=0)throw Error('ZEN-TTS感情の割合の合計を0より大きくしてください。');
 return result;
}
function validateZenOptions(m:any) {
  const pitch=m.pitch===undefined?0:m.pitch;
  if(!Number.isFinite(pitch)||pitch< -6||pitch>12)throw Error("ZEN-TTSの高さは-6～+12半音です。");
  const dict=m.dict===undefined?[]:m.dict;
  if(!Array.isArray(dict)||dict.length>100)throw Error("ZEN-TTS辞書の形式が不正です。");
  const safe=dict.map((e:any)=>{
    if(!e||typeof e.surface!=="string"||!e.surface.trim()||e.surface.length>60||typeof e.reading!=="string"||!e.reading.trim()||e.reading.length>80||!/^[ぁ-ゖァ-ヺー]+$/.test(e.reading))throw Error("ZEN-TTS辞書の表記・読みを確認してください。");
    if(e.accent!==undefined&&(!Number.isInteger(e.accent)||e.accent<0||e.accent>e.reading.length))throw Error("ZEN-TTS辞書のアクセント型が不正です。");
    if(e.pitch!==undefined&&(!Array.isArray(e.pitch)||e.pitch.length>e.reading.length||e.pitch.some((v:unknown)=>typeof v!=="number"||!Number.isFinite(v)||v<-6||v>6)))throw Error("ZEN-TTS辞書の拍の高さは-6～+6半音です。");
    return {surface:e.surface,reading:e.reading,...(e.accent===undefined?{}:{accent:e.accent}),...(e.pitch===undefined?{}:{pitch:e.pitch})};
  });
  return {pitch,dict:safe};
}


const scope = self as unknown as { onmessage: ((e: MessageEvent<any>)=>void)|null; postMessage(m:unknown, transfer?:Transferable[]):void };
const notify=(text:string)=>scope.postMessage({type:'progress',text});
async function loadVoice(id:VoiceId) {
  if (models.has(id)) {const t=models.get(id)!;models.delete(id);models.set(id,t);return t;}
  while(models.size>=2){const first=models.keys().next().value!;models.get(first)!.destroy();models.delete(first);}
  notify('ZEN-TTS 日本語モデルを読み込み中: '+id);
  const t=await ZenTts.load({backend:'cpu',model:ztmUrl(id),modelsUrl:root+'models',cpuWasmUrl:root+'cpu/tts-cpu.wasm'});
  if(t.voice!==id){t.destroy();throw Error('日本語音声モデルが指定と一致しません。');}
  models.set(id,t);return t;
}
scope.onmessage=async ({data:m})=>{
 if(active||!['load','generate'].includes(m?.type))return;
 active=true;
 try{
  const id=String(m.voice||'').replace(/^ja_JP-zen-/,'');
  if(!voices.has(id)||m.voice!=='ja_JP-zen-'+id)throw Error('未対応のZEN-TTS音声です。');
  if(m.type==='generate' && (typeof m.text!=='string'||!m.text.trim()||m.text.length>2500||!Number.isFinite(m.speed)||m.speed<SPEED_MIN||m.speed>SPEED_MAX))throw Error('原稿、またはZEN-TTSの速度（0.5～1.5）を確認してください。');
  const emotion=m.type==='generate'?validateEmotion(m.emotion):undefined;
  const model=await loadVoice(id as VoiceId);
  if(m.type==='load'){scope.postMessage({type:'loaded',id:m.id,voice:m.voice});return;}
  notify('ZEN-TTS 日本語音声を合成中: '+id);
  const chunks:Float32Array[]=[];
  let total=0;
  for await(const result of model.speakStream(m.text,{speed:m.speed,emotion,...validateZenOptions(m)})){
   if(result.sampleRate!==SAMPLE_RATE)throw Error('ZEN-TTS音声のサンプルレートが異なります。');
   if(result.pcm.length===0)throw Error('ZEN-TTSの生成音声が空です。');
   for(const sample of result.pcm){if(!Number.isFinite(sample))throw Error('ZEN-TTSに不正な音声サンプルがあります。');}
   chunks.push(result.pcm);total+=result.pcm.length;
  }
  if(!total)throw Error('ZEN-TTSの生成音声が空です。');
  const pcm=new Float32Array(total);let offset=0;for(const chunk of chunks){pcm.set(chunk,offset);offset+=chunk.length;}
  const buffer=await wavBlob(pcm,SAMPLE_RATE).arrayBuffer();scope.postMessage({type:'done',id:m.id,buffer},[buffer]);
 }catch(e){scope.postMessage({type:'error',id:m.id,message:e instanceof Error?e.message:String(e)});}
 finally{active=false;}
};
