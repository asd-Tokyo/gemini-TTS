// Japanese Hi-Fi-CAPTAIN adapter for Listening Studio.
// Uses existing Piper Plus OpenJTalk WASM (MIT), translates its raw mora
// features into Piper Japanese IPA symbols, and shares one two-speaker ONNX.
//
// Reference format: OHF-Voice/piper1-gpl src/piper_tts/phonemize_japanese.py
// commit 5c537beb366e6bec94f217a8a8953362d68b9922 (GPL-3.0).
// Model/data provenance and permitted-use conditions are in the model card.
// This adapter is supplied as source, under GPL-3.0-or-later.
// https://github.com/OHF-Voice/piper1-gpl/blob/5c537beb366e6bec94f217a8a8953362d68b9922/src/piper_tts/phonemize_japanese.py
export const HFC_REVISION='6992629d6fdfcf57cbf19cae34e747a532a390f6';
export const HFC_BASE='https://huggingface.co/rhasspy/piper-voices/resolve/'+HFC_REVISION+'/ja/ja_JP/hi_fi_captain/medium/ja_JP-hi_fi_captain-medium.onnx';

// IDs match the Japanese section of Piper Plus's current config. Only used
// as a frontend label vocabulary; these IDs never enter HFC's model.
const rawSymbols=['_','^','$','?','\uE016','\uE017','\uE018','#','[',']','a','i','u','e','o','A','I','U','E','O','\uE000','\uE001','\uE002','\uE003','\uE004','N','\uE019','\uE01A','\uE01B','\uE01C','\uE005','q','k','\uE006','\uE007','g','\uE008','\uE009','t','\uE00A','d','\uE00B','p','\uE00C','b','\uE00D','\uE00E','\uE00F','s','\uE010','z','j','\uE011','f','h','\uE012','v','n','\uE013','m','\uE014','r','\uE015','w','y'];
const rawConfig={phoneme_id_map:Object.fromEntries(rawSymbols.map((v,i)=>[v,[i]])),language_id_map:{ja:0}};
const nativeTokenMap={
 '\uE000':'a:','\uE001':'i:','\uE002':'u:','\uE003':'e:','\uE004':'o:',
 '\uE005':'cl','\uE006':'ky','\uE007':'kw','\uE008':'gy','\uE009':'gw',
 '\uE00A':'ty','\uE00B':'dy','\uE00C':'py','\uE00D':'by','\uE00E':'ch',
 '\uE00F':'ts','\uE010':'sh','\uE011':'zy','\uE012':'hy','\uE013':'ny',
 '\uE014':'my','\uE015':'ry','\uE016':'?','\uE017':'?','\uE018':'?',
 '\uE019':'N','\uE01A':'N','\uE01B':'N','\uE01C':'N','q':'cl'
};
const ipaMap={
 a:'a',i:'i',u:'ɯ',e:'e',o:'o',k:'k',ky:'kʲ',kw:'kʷ',g:'ɡ',gy:'ɡʲ',gw:'ɡʷ',s:'s',sh:'ɕ',
 z:'z',j:'dʑ',zy:'dʑ',t:'t',ts:'ts',ty:'tʲ',ch:'tɕ',d:'d',dy:'dʲ',n:'n',ny:'nʲ',h:'h',
 hy:'hʲ',f:'ɸ',b:'b',by:'bʲ',p:'p',py:'pʲ',m:'m',my:'mʲ',y:'j',r:'ɾ',ry:'ɾʲ',w:'w',v:'v',N:'ɴ',cl:'ʔ'
};
const isMora=p=> /^[aiueo]:?$/.test(p)||p==='N'||p==='cl';
const splitSentences=text=>text.trim().match(/(?:[^。．！？!?]*[。．！？!?]+[」』）】〉》”’"')\]\s]*|[^。．！？!?]+$)/gu)?.map(s=>s.trim()).filter(Boolean)||[];

// Converts the existing WASM's padded ID/feature vector to phonemes expected
// by HFC. Explicit markers [ and ] are discarded because they have a different
// interpretation in Piper Plus; accent transitions are recovered independently
// from relative nucleus and mora positions.
export function convertFrontend(result){
 const ids=Array.from(result.phonemeIds),features=Array.from(result.prosodyFeatures);
 if(ids.length*3!==features.length||ids.length%2!==1||ids[0]!==1||ids.some((id,i)=>i%2===1&&id!==0))
  throw Error('HFC日本語音素列の形式を確認できません。');
 const unknown=Array.from(result.droppedSymbols||[]);
 // Source token '_' at an *even* position is a real intra-sentence pause.
 // The alternating '_' at odd positions is padding. Do not conflate them.
 if(unknown.length)throw Error('HFC未対応の日本語音素：'+unknown.join(' '));
 const raw=[];
 let final='.';
 for(let i=2;i<ids.length;i+=2){
  const symbol=rawSymbols[ids[i]];
  if(symbol===undefined)throw Error('HFC日本語音素IDが未対応：'+ids[i]);
  if(symbol==='['||symbol===']'||symbol==='#')continue;
  let phoneme=nativeTokenMap[symbol]??symbol;
  if(phoneme==='$'){final='.';continue;}
  if(phoneme==='?'){final='?';continue;}
  if(phoneme==='_'){raw.push({p:',',a1:null,a2:null,a3:null});continue;}
  if(/^[AIUEO]$/.test(phoneme))phoneme=phoneme.toLowerCase();
  const [a1,a2,a3]=features.slice(3*i,3*i+3);
  raw.push({p:phoneme,a1,a2,a3});
 }
 const ipa=[];
 for(let i=0;i<raw.length;i++){
  const {p,a1,a2,a3}=raw[i],next=raw[i+1]?.a2;
  if(p===','){ipa.push(',');continue;}
  if(p.endsWith(':')&&p.length===2&&ipaMap[p[0]])ipa.push(...ipaMap[p[0]],...ipaMap[p[0]]);
  else if(ipaMap[p])ipa.push(...ipaMap[p]);
  else throw Error('HFC未対応の日本語音素：'+p);
  if(!Number.isInteger(a2)||!Number.isInteger(a3)||a2<1||a3<1)continue;
  // OpenJTalk's phrase length equals its current mora index plus remaining
  // mora count minus 1. Match Piper Japanese's choice/order of transitions.
  if(a3===1&&next===1&&isMora(p))ipa.push('#');
  else if(a1===0&&next===a2+1&&a3>1)ipa.push('↓');
  else if(a2===1&&next===2)ipa.push('↑');
 }
 if(!ipa.length||ipa.every(t=>t===','))throw Error('HFC日本語音素列が空です。');
 ipa.push(final);
 return ipa;
}
export function createHfcFrontend(wasmModule){
 const phonemizer=new wasmModule.WasmPhonemizer(JSON.stringify(rawConfig));
 return {phonemize(text){
  return splitSentences(text).map(sentence=>{
   const r=phonemizer.phonemize(sentence,'ja');
   try{return convertFrontend(r);}finally{r.free();}
  });
 },dispose(){phonemizer.free();}};
}
export function phonemesToHfcIds(ipa,config){
 const lookup=token=>{
  const ids=config.phoneme_id_map[token];
  if(!Array.isArray(ids)||!ids.length)throw Error('HFCモデルに対応する音素がありません：'+token);
  return ids;
 };
 const pad=lookup('_'),out=[...lookup('^'),...pad];
 for(const token of ipa)out.push(...lookup(token),...pad);
 out.push(...lookup('$'));
 return out;
}
function encodeWave(chunks,rate){
 let total=0,peak=0;
 for(const p of chunks){total+=p.length;for(const v of p){if(!Number.isFinite(v))throw Error('HFC音声に不正な値があります。');peak=Math.max(peak,Math.abs(v));}}
 if(!total||peak<1e-7)throw Error('HFC日本語音声が空です。');
 const buf=new ArrayBuffer(44+total*2),v=new DataView(buf);
 const ascii=(off,a)=>{for(let i=0;i<a.length;i++)v.setUint8(off+i,a.charCodeAt(i));};
 ascii(0,'RIFF');v.setUint32(4,36+total*2,true);ascii(8,'WAVE');ascii(12,'fmt ');
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);
 v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
 ascii(36,'data');v.setUint32(40,total*2,true);
 // Match the existing Piper / Piper Plus path: raw float-to-PCM conversion,
 // clipping only outside [-1,1]. No per-utterance gain normalization.
 let pos=44;for(const p of chunks)for(const k of p){const q=Math.max(-1,Math.min(1,k));v.setInt16(pos,q<0?q*32768:q*32767,true);pos+=2;}
 return buf;
}
async function fetchBlob(url){
 const cacheKey='listening-studio-hfc-'+HFC_REVISION;
 const cache=(typeof caches!=='undefined'&&globalThis.isSecureContext)?await caches.open(cacheKey).catch(()=>null):null;
 const cached=cache?await cache.match(url):null;
 if(cached)return cached;
 const r=await fetch(url);
 if(!r.ok)throw Error('HFCモデル取得失敗：HTTP '+r.status);
 if(cache)try{await cache.put(url,r.clone());}catch(e){console.warn('HFCキャッシュ保存不可',e);}
 return r;
}
export async function createHfc({ort,wasmModule,notify=()=>{},modelUrl=HFC_BASE,config=null}){
 notify('HFC日本語：モデル情報を読み込み中…');
 const cfg=config??await (await fetchBlob(modelUrl+'.json')).json();
 if(cfg.phoneme_type!=='japanese'||cfg.num_speakers!==2||cfg.speaker_id_map?.male!==1||cfg.speaker_id_map?.female!==0||cfg.audio?.sample_rate!==22050)
  throw Error('HFC日本語モデル設定不一致');
 const frontend=createHfcFrontend(wasmModule);
 try{
  notify('HFC日本語：モデルを取得・読み込み中…');
  const res=await fetchBlob(modelUrl);
  const session=await ort.InferenceSession.create(await res.arrayBuffer(),{executionProviders:['wasm'],graphOptimizationLevel:'all'});
  for(const k of ['input','input_lengths','scales','sid'])if(!session.inputNames.includes(k))throw Error('HFCモデル入力が不一致：'+k);
  return {
   sampleRate:22050,
   phonemize(text){return frontend.phonemize(text);},
   async synthesize(text,{speakerId=1,speed=1}={}){
    if(typeof text!=='string'||!text.trim()||text.length>2500||![0,1].includes(speakerId)||!Number.isFinite(speed)||speed<.5||speed>2)throw Error('HFC日本語原稿または速度を確認してください。');
    const phones=frontend.phonemize(text),chunks=[];
    notify('HFC日本語：音声を合成中…');
    for(const p of phones){
     const ids=phonemesToHfcIds(p,cfg);
     const feeds={input:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),
       input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),
       scales:new ort.Tensor('float32',Float32Array.of(cfg.inference.noise_scale,cfg.inference.length_scale/speed,cfg.inference.noise_w),[3]),
       sid:new ort.Tensor('int64',BigInt64Array.of(BigInt(speakerId)),[1])};
     const output=await session.run(feeds);
     try{const samples=output[session.outputNames[0]]?.data;
       if(!samples?.length)throw Error('HFCモデルの音声出力がありません。');
       chunks.push(Float32Array.from(samples));
     }finally{for(const t of Object.values(output))t.dispose?.();for(const t of Object.values(feeds))t.dispose?.();}
    }
    return encodeWave(chunks,22050);
   },
   async dispose(){frontend.dispose();await session.release?.();}
  };
 }catch(e){frontend.dispose();throw e;}
}
