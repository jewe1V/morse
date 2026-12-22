import {decodeCode,dotDuration} from './morse';
export interface DecodeSettings {frequency:number; threshold:number; auto:boolean; speed:number; language:'ru'|'en';shortZero:boolean;}
export interface DecodeResult {text:string;code:string;dot:number;segments:{on:boolean;duration:number}[];}
/** Tone-selective envelope detector; all audio stays in the browser. */
export function decodeSamples(samples:Float32Array,rate:number,s:DecodeSettings):DecodeResult {
  const frame=Math.max(32,Math.round(rate*.008)), amplitudes:number[]=[], coeff=2*Math.cos(2*Math.PI*s.frequency/rate);
  for(let start=0;start+frame<=samples.length;start+=frame){let q1=0,q2=0;for(let j=0;j<frame;j++){const q=samples[start+j]+coeff*q1-q2;q2=q1;q1=q;}amplitudes.push(2*Math.sqrt(Math.max(0,q1*q1+q2*q2-coeff*q1*q2))/frame);}
  const peak=amplitudes.reduce((a,b)=>Math.max(a,b),0);if(peak<.0005)throw new Error('Тон не найден. Проверьте частоту и уровень записи.');
  const threshold=peak*s.threshold,flags=amplitudes.map(x=>x>=threshold);
  // Bridge one-frame dropouts without turning isolated noise spikes into a tone.
  for(let i=1;i<flags.length-1;i++)if(flags[i-1]===flags[i+1])flags[i]=flags[i-1];
  const segments:{on:boolean;duration:number}[]=[];let prev=flags[0],n=0;
  for(const on of flags){if(on===prev)n++;else{segments.push({on:prev,duration:n*frame/rate});n=1;prev=on;}}segments.push({on:prev,duration:n*frame/rate});
  const tones=segments.filter(x=>x.on&&x.duration>.016).map(x=>x.duration).sort((a,b)=>a-b);
  if(!tones.length)throw new Error('Не удалось выделить точки и тире.');
  let dot=dotDuration(s.speed);if(s.auto){const short=tones.slice(0,Math.max(1,Math.ceil(tones.length*.4)));dot=short[Math.floor(short.length/2)];}
  let text='',current='',code='';
  const flush=()=>{if(current){text+=decodeCode(current,s.language,s.shortZero);code+=current+' ';current='';}};
  for(const seg of segments){if(seg.on)current+=seg.duration>dot*2?'-':'.';else if(current&&seg.duration>dot*2){flush();if(seg.duration>dot*5.5){text+=' ';code+='/ ';}}}flush();
  return {text:text.trim(),code:code.trim(),dot,segments};
}
