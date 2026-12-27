// @ts-nocheck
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


// Listening Studio's independent graph adapter; the ZEN-TTS runtime is unchanged.
function lsSentenceParts(text,speed){
  const max=speed<1?Math.max(20,Math.floor(120*speed)):120;
  const out=[];
  for(const line of text.split(/\r?\n+/))for(const match of line.matchAll(/[^。！？!?]+[。！？!?]*|[。！？!?]+/gu)){
    let rest=match[0].trim();
    while(rest.length>max){const head=rest.slice(0,max),cut=Math.max(...['、','，',',',' '].map(c=>head.lastIndexOf(c)));const i=cut>0?cut+1:max;out.push(rest.slice(0,i).trim());rest=rest.slice(i).trim();}
    if(rest&&/[^\s。！？!?、，,]/u.test(rest))out.push(rest);
  }return out;
}
function lsGraph(model,result){
  const ph=Array.from(result.phones),marks=Array.from(result.marks),f0=Array.from(result.f0),dur=Array.from(result.dur);
  if(!ph.length||ph.length!==marks.length||f0.length!==ph.length+2||dur.length!==ph.length+2)throw Error('ZEN-TTSの音声解析結果が一致しません。');
  const reverse=new Map();
  for(const [kana,pair] of Object.entries(model.meta.kana||{})){const key=pair.filter(Boolean).join(' ');if(!reverse.has(key)||kana.length<reverse.get(key).length)reverse.set(key,kana);}
  const ends=new Set(['a','i','u','e','o','N','a:','i:','u:','e:','o:','q']);
  const groups=[];let start=0;
  function push(end,punctuation=false){
    if(end<start)return;
    const sounds=ph.slice(start,end+1),key=sounds.join(' '),last=sounds.at(-1);
    const label=punctuation?({'.':'。',',':'、','?':'？','!':'！','-':'―'}[last]||last):reverse.get(key)||({N:'ン',q:'ッ','a:':'アー','i:':'イー','u:':'ウー','e:':'エー','o:':'オー'}[last])||key;
    const tone=result.prosody.acc.tone[end+1];const mark=marks[end];const frames=dur.slice(start+1,end+2).reduce((x,y)=>x+y,0);
    groups.push({label,start,end,punctuation,tone,mark,f0:f0[end+1],frames,phones:sounds});start=end+1;
  }
  for(let i=0;i<ph.length;i++){
    if(ends.has(ph[i]))push(i);
    else if((Array.isArray(model.meta.punctuation)&&model.meta.punctuation.includes(ph[i]))||['.',',','?','!','-','、','。','？','！','_'].includes(ph[i])){
      if(i>start)push(i-1);push(i,true);
    }
  }if(start<ph.length)push(ph.length-1);
  if(groups.some(g=>!Number.isFinite(g.f0)||!Number.isFinite(g.frames)))throw Error('音高・長さの解析値が不正です。');
  return {phones:ph,marks,groups,frameMs:512000/44100};
}
function lsValidateEdits(value){
  if(value===undefined)return [];
  if(!Array.isArray(value)||value.length>100)throw Error('音高編集の形式が不正です。');
  return value.map(e=>{
    if(!e||typeof e.text!=='string'||!e.text.trim()||e.text.length>160||!Array.isArray(e.phones)||!e.phones.length||e.phones.length>512||e.phones.some(p=>typeof p!=='string')||!Array.isArray(e.marks)||e.marks.length!==e.phones.length||e.marks.some(m=>!Number.isInteger(m)||m<0||m>4)||!Array.isArray(e.f0Add)||!Array.isArray(e.durScale)||e.f0Add.length!==e.phones.length||e.durScale.length!==e.phones.length||e.f0Add.some(x=>!Number.isFinite(x)||x<-6||x>6)||e.durScale.some(x=>!Number.isFinite(x)||x<.5||x>2))throw Error('音高・長さの編集値が不正です。');
    return e;
  });
}
async function lsEditedSpeech(model,text,opts,emotion,edit){
  if(!edit)return model.speak(text,{...opts,emotion});
  const a=await model.analyze(text,opts.dict);
  if(JSON.stringify(Array.from(a.phones))!==JSON.stringify(edit.phones)||JSON.stringify(Array.from(a.marks))!==JSON.stringify(edit.marks))throw Error('音の並びが変化しました。文章の読みと高さを再解析してください。');
  const sum=Object.values(emotion).reduce((a,b)=>a+b,0);
  const blend=Object.fromEntries(Object.entries(emotion).map(([k,v])=>[k,v/sum]));
  return model.speakWith(text,{...opts,blend,f0Add:edit.f0Add,durScale:edit.durScale});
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
 if(active||!['load','generate','inspect'].includes(m?.type))return;
 active=true;
 try{
  const id=String(m.voice||'').replace(/^ja_JP-zen-/,'');
  if(!voices.has(id)||m.voice!=='ja_JP-zen-'+id)throw Error('未対応のZEN-TTS音声です。');
  if(m.type!=='load' && (typeof m.text!=='string'||!m.text.trim()||m.text.length>2500||!Number.isFinite(m.speed)||m.speed<SPEED_MIN||m.speed>SPEED_MAX))throw Error('原稿、またはZEN-TTSの速度（0.5～1.5）を確認してください。');
  const emotion=m.type!=='load'?validateEmotion(m.emotion):undefined;
  const model=await loadVoice(id as VoiceId);
  if(m.type==='load'){scope.postMessage({type:'loaded',id:m.id,voice:m.voice});return;}
  notify('ZEN-TTS 日本語音声を合成中: '+id);
    const opts={speed:m.speed,...validateZenOptions(m)};
    const edits=lsValidateEdits(m.graphEdits);
    if(m.type==='inspect'){
      const parts=lsSentenceParts(m.text,m.speed);
      if(parts.length!==1||parts[0]!==m.text.trim())throw Error('グラフ編集は1回に1文です。短い文を選択してください。');
      const result=await model.speak(parts[0],{...opts,emotion});
      scope.postMessage({type:'inspected',id:m.id,graph:lsGraph(model,result)});
      return;
    }
    const chunks:Float32Array[] = [];
    let total = 0;
    async function* stream(){
      if(!edits.length){yield* model.speakStream(m.text,{...opts,emotion});return;}
      for(const sentence of lsSentenceParts(m.text,m.speed)){
        const out=await lsEditedSpeech(model,sentence,opts,emotion,edits.find(e=>e.text===sentence));
        yield {pcm:out.audio,sampleRate:out.sampleRate};
      }
    }
    for await (const result of stream()) {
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
