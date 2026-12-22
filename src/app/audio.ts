import {waveSample, type AudioSettings, type Timeline} from './morse';
import {activateAudioContext,selectPlaybackSession} from './audio-session';
export class MorseAudio {
  context?: AudioContext;
  private master?: GainNode;
  private nodes: AudioScheduledSourceNode[]=[];
  private noise?: AudioBufferSourceNode;
  private noiseGain?: GainNode;
  private keyNode?: AudioBufferSourceNode;
  private keyGain?: GainNode;
  startedAt=0;
  async init(s:AudioSettings) {
    selectPlaybackSession(globalThis.navigator as Navigator & {audioSession?:{type:string}});
    if(!this.context||this.context.state==='closed'){
      const Context=globalThis.AudioContext||(globalThis as typeof globalThis & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if(!Context)throw new Error('Этот браузер не поддерживает воспроизведение Web Audio.');
      this.context=new Context({latencyHint:'interactive'});this.master=undefined;
    }
    if(!this.master){this.master=this.context.createGain();this.master.connect(this.context.destination);}
    this.master.gain.value=s.volume/100*.45;
    await activateAudioContext(this.context);
  }
  /** Use the time reaching the output device, rather than the render-ahead clock. */
  outputTime():number {
    const ctx=this.context;if(!ctx)return 0;
    const timestamp=ctx.getOutputTimestamp?.();
    if(timestamp && typeof timestamp.contextTime==='number' && typeof timestamp.performanceTime==='number' && timestamp.contextTime>0 && timestamp.performanceTime>0){
      const time=timestamp.contextTime+Math.max(0,performance.now()-timestamp.performanceTime)/1000;
      return Math.min(ctx.currentTime,time);
    }
    return Math.max(0,ctx.currentTime-(ctx.outputLatency||ctx.baseLatency||0));
  }
  setVolume(s:AudioSettings){ if(this.master&&this.context)this.master.gain.setTargetAtTime(s.volume/100*.45,this.context.currentTime,.02); }
  private buffer(s:AudioSettings) {
    const ctx=this.context!, length=ctx.sampleRate, buffer=ctx.createBuffer(1,length,ctx.sampleRate), data=buffer.getChannelData(0);
    const cycles=Math.round(s.frequency);
    for(let i=0;i<length;i++)data[i]=waveSample(i*cycles/ctx.sampleRate,s.waveform,s.shape);
    return buffer;
  }
  async play(t:Timeline,s:AudioSettings) {
    this.stop(); await this.init(s); const ctx=this.context!; this.startedAt=ctx.currentTime+.08;
    const sample=this.buffer(s), duration=t.duration;
    // One looped source and one automation envelope keeps long lessons inexpensive.
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=sample;source.loop=true;source.connect(gain);gain.connect(this.master!);gain.gain.setValueAtTime(0,ctx.currentTime);
    for(const e of t.events) {const at=this.startedAt+e.start, rise=Math.max(.001,e.duration*s.rise/100),fall=Math.max(.001,e.duration*s.fall/100);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(1,at+Math.min(rise,e.duration*.45));gain.gain.setValueAtTime(1,at+e.duration-Math.min(fall,e.duration*.45));gain.gain.linearRampToValueAtTime(0,at+e.duration);}
    source.start(this.startedAt);source.stop(this.startedAt+duration+.05);this.nodes.push(source);source.onended=()=>{source.disconnect();gain.disconnect();};
    this.setNoise(s.noise);return this.startedAt;
  }
  async keyDown(s:AudioSettings) { if(this.keyNode)return;await this.init(s);if(this.keyNode)return;const ctx=this.context!,source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.buffer(s);source.loop=true;source.connect(gain);gain.connect(this.master!);gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(1,ctx.currentTime+.004);source.start();this.keyNode=source;this.keyGain=gain; }
  keyUp(){if(!this.keyNode)return;const source=this.keyNode,gain=this.keyGain!,ctx=this.context!;gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setTargetAtTime(0,ctx.currentTime,.002);source.stop(ctx.currentTime+.015);source.onended=()=>{source.disconnect();gain.disconnect();};this.keyNode=undefined;}
  setNoise(level:number) {
    if(this.noise){try{this.noise.stop();}catch{}this.noise.disconnect();this.noiseGain?.disconnect();this.noise=undefined;}
    if(!level||!this.context||!this.master)return;
    const ctx=this.context,buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);
    let brown=0;for(let i=0;i<data.length;i++){const white=Math.random()*2-1;brown=(brown+.02*white)/1.02;data[i]=level===2?brown*8:level===3?Math.sin(i*.14)*white:level===4?white*(Math.sin(i/1100)>.95?1:.05):level===5?Math.sin(i*2*Math.PI*850/ctx.sampleRate)*.8:level===6?(Math.random()>.99?white:0):level===7?white*.4+Math.sin(i*.06)*.4:white;}
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=true;gain.gain.value=.3;source.connect(gain);gain.connect(this.master);source.start();this.noise=source;this.noiseGain=gain;
  }
  stop(){for(const source of this.nodes){try{source.stop();}catch{}source.disconnect();}this.nodes=[];this.keyUp();this.setNoise(0);}
  async wav(t:Timeline,s:AudioSettings):Promise<Blob> {
    const rate=22050,size=Math.ceil((t.duration+.1)*rate);if(t.duration>1800)throw new Error('Для WAV выберите передачу короче 30 минут.');
    const pcm=new Float32Array(size);
    for(const e of t.events){const start=Math.round(e.start*rate),len=Math.round(e.duration*rate);for(let j=0;j<len&&start+j<size;j++){const envelope=Math.min(1,j/Math.max(1,len*s.rise/100),(len-j)/Math.max(1,len*s.fall/100));pcm[start+j]=waveSample(j*s.frequency/rate,s.waveform,s.shape)*envelope*s.volume/100*.7;}}
    const result=new ArrayBuffer(44+size*2),v=new DataView(result);const ascii=(o:number,x:string)=>[...x].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));ascii(0,'RIFF');v.setUint32(4,36+size*2,true);ascii(8,'WAVE');ascii(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ascii(36,'data');v.setUint32(40,size*2,true);for(let i=0;i<size;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,pcm[i]))*32767,true);return new Blob([result],{type:'audio/wav'});
  }
}
