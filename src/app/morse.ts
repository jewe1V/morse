export const LATIN: Record<string, string> = {
  A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..'
};
export const RUSSIAN: Record<string, string> = {
  А:'.-',Б:'-...',В:'.--',Г:'--.',Д:'-..',Е:'.',Ё:'.',Ж:'...-',З:'--..',И:'..',Й:'.---',К:'-.-',Л:'.-..',М:'--',Н:'-.',О:'---',П:'.--.',Р:'.-.',С:'...',Т:'-',У:'..-',Ф:'..-.',Х:'....',Ц:'-.-.',Ч:'---.',Ш:'----',Щ:'--.-',Ъ:'--.--',Ы:'-.--',Ь:'-..-',Э:'..-..',Ю:'..--',Я:'.-.-'
};
export const DIGITS: Record<string, string> = {'0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.'};
export const PUNCTUATION: Record<string, string> = {'=':'-...-','.':'......',',':'.-.-.-',':':'---...',';':'-.-.-.','(':'-.--.',')':'-.--.-',"'":'.----.','"':'.-..-.','«':'.-..-.','»':'.-..-.','-':'-....-','/':'-..-.','?':'..--..','!':'--..--','@':'.--.-.'};
export const MORSE = {...LATIN, ...RUSSIAN, ...DIGITS, ...PUNCTUATION};
export const PRESETS = ['12345','67890','12345 67890','ЕТАНИМ','ЕТАНИМ СУДК','ЕТАНИМ СУДК ВРГО','ЕТАНИМ СУДК ВРГО ЧШЖХ','ЕТАНИМ СУДК ВРГО ЧШЖХ БЬЙП','ЕТАНИМ СУДК ВРГО ЧШЖХ БЬЙП ЗЩЦЫ','ЕТАНИМ СУДК ВРГО ЧШЖХ БЬЙП ЗЩЦЫ ЛФЮЯЭЪ','=.,:;(\'"-/?!@','etanim','etanim sudk','etanim sudk wrgo','etanim sudk wrgo vh','etanim sudk wrgo vh bxjp','etanim sudk wrgo vh bxjp zqcy','etanim sudk wrgo vh bxjp zqcy lf'];
export interface TransmissionSettings {
  count: number; unit: 'groups'|'chars'; speed: number; repeat: number; charGap: number; wordGap: number; pauseUnit: 'dots'|'dashes'; noRepeat: boolean; shortZero: boolean; group: boolean; hide: boolean; sensor: boolean; start: boolean; end: boolean; startText: string; endText: string; source: 'random'|'manual'|'file'; alphabet: string; manual: string;
}
export interface AudioSettings { frequency: number; volume: number; waveform: 'sine'|'type1'|'type2'|'type3'; shape: number; rise: number; fall: number; noise: number; }
export const transmissionDefaults: TransmissionSettings = {count:50,unit:'groups',speed:10,repeat:1,charGap:3,wordGap:7,pauseUnit:'dots',noRepeat:false,shortZero:false,group:true,hide:false,sensor:false,start:false,end:false,startText:'=',endText:'',source:'random',alphabet:'12345 67890',manual:'Азбука-Морзе!'};
export const audioDefaults: AudioSettings = {frequency:800,volume:100,waveform:'type1',shape:50,rise:5,fall:5,noise:0};
export function clean(text: string): string { return [...text.toUpperCase()].filter(c=>MORSE[c] || /\s/.test(c)).join('').replace(/\s+/g,' ').trim(); }
export function grouped(text: string): string { return (text.replace(/\s/g,'').match(/.{1,5}/gu)||[]).join(' '); }
export function codeFor(char: string, shortZero = false): string { return char==='0' && shortZero ? '-' : MORSE[char.toUpperCase()] || ''; }
export function decodeCode(code: string, alphabet: 'ru'|'en'='ru', shortZero=false): string {
  if(shortZero && code==='-') return '0';
  const table = {...(alphabet==='ru'?RUSSIAN:LATIN),...DIGITS,...PUNCTUATION};
  return Object.entries(table).find(([c,v])=>v===code && c!=='Ё' && c!=='«' && c!=='»')?.[0] || '�';
}
export function generate(alphabet: string, count: number, unit: 'groups'|'chars', noRepeat=false, rng=Math.random): string {
  const chars = [...new Set(clean(alphabet).replace(/\s/g,''))];
  if(!chars.length) throw new Error('Укажите хотя бы один поддерживаемый знак.');
  if(noRepeat && chars.length<2) throw new Error('Для текста без повторов нужны хотя бы два разных знака.');
  const length = Math.max(1,Math.min(25000,Math.round(count*(unit==='groups'?5:1))));
  let result='';
  for(let i=0;i<length;i++) { const pool=noRepeat?chars.filter(c=>c!==result.at(-1)):chars; result+=pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))]; }
  return grouped(result);
}
export interface ToneEvent { start: number; duration: number; index: number; char: string; code: string; }
export interface Timeline { events: ToneEvent[]; duration: number; text: string; dot: number; }
/** Recovered from SoundPlay::Play: 81695 / charactersPerMinute samples at 22050 Hz. */
export function dotDuration(speed:number,unit:'groups'|'chars'='groups'):number {return Math.floor(81695/(Math.max(1,Number(speed))*(unit==='groups'?5:1)))/22050;}
export function timeline(input: string, s: TransmissionSettings): Timeline {
  const text=clean(input), events: ToneEvent[]=[];
  if(!text) throw new Error('В тексте нет знаков азбуки Морзе.');
  const dot=dotDuration(s.speed,s.unit), factor=s.pauseUnit==='dashes'?3:1;
  let time=0;
  [...text].forEach((char,index)=>{
    if(char===' ') return;
    const code=codeFor(char,s.shortZero);
    for(let r=0;r<Math.max(1,s.repeat);r++) {
      [...code].forEach((signal,j)=>{const duration=dot*(signal==='-'?3:1); events.push({start:time,duration,index,char,code});time+=duration;if(j<code.length-1)time+=dot;});
      if(r<s.repeat-1) time+=Math.max(1,s.charGap)*factor*dot;
    }
    if(index<text.length-1) time+=dot*factor*(text[index+1]===' '?Math.max(1,s.wordGap):Math.max(1,s.charGap));
  });
  return {events,duration:time,text,dot};
}
export function prepareText(raw: string,s: TransmissionSettings): string {
  let text=clean(raw);
  if(s.noRepeat && s.source!=='random') text=[...text].filter((c,i,a)=>c===' '||c!==a[i-1]).join('');
  if(s.group) text=grouped(text);
  return [s.start?clean(s.startText):'',text,s.end?clean(s.endText):''].filter(Boolean).join(' ');
}
export function score(expected: string, actual: string) { const a=clean(expected).replace(/\s/g,''),b=clean(actual).replace(/\s/g,''); let correct=0; for(let i=0;i<Math.max(a.length,b.length);i++) if(a[i] && a[i]===b[i])correct++; return {total:Math.max(a.length,b.length),correct,errors:Math.max(a.length,b.length)-correct,accuracy:a.length||b.length?Math.round(100*correct/Math.max(a.length,b.length)):100}; }
export function formatTime(seconds: number): string { const s=Math.max(0,Math.ceil(seconds)); return `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`; }
export function waveSample(phase: number, type: AudioSettings['waveform'], shape: number): number {
  const p=((phase%1)+1)%1;
  if(type==='sine')return Math.sin(p*2*Math.PI);
  const k=Math.min(.99,Math.max(.01,shape/100));
  const q=(p*4)%4;
  const sign=q<2?1:-1, t=q<=1?q:q<=2?2-q:q<=3?q-2:4-q;
  if(type==='type1') return sign*(t<1-k?k*t/(1-k):k+(1-k)*(t-1+k)/k);
  if(type==='type2') return Math.sin(p*2*Math.PI)>=0?Math.pow(Math.sin(p*2*Math.PI),k*3+.1):-Math.pow(-Math.sin(p*2*Math.PI),k*3+.1);
  return p<k?1:-1;
}
