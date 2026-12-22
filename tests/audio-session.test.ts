import {test} from 'node:test';
import assert from 'node:assert/strict';
import {activateAudioContext,selectPlaybackSession} from '../src/app/audio-session.ts';
import {MorseAudio} from '../src/app/audio.ts';
import {audioDefaults} from '../src/app/morse.ts';

test('WebKit uses the playback session instead of ambient audio',()=>{
  const host={audioSession:{type:'auto'}};selectPlaybackSession(host);assert.equal(host.audioSession.type,'playback');
});
test('missing or unavailable AudioSession does not break other browsers',()=>{
  assert.doesNotThrow(()=>selectPlaybackSession({}));
  assert.doesNotThrow(()=>selectPlaybackSession({get audioSession(){throw Error('not supported');}}));
});
function audioContext(){
  const calls:string[]=[];let resolve!:()=>void;
  const resumed=new Promise<void>(r=>resolve=r);
  const source={buffer:null,connect:()=>calls.push('connect'),disconnect:()=>{},start:()=>calls.push('unlock'),onended:null};
  const ctx={state:'interrupted',sampleRate:48000,destination:{},resume:()=>{calls.push('resume');return resumed;},createBufferSource:()=>source,createBuffer:()=>({}),createGain:()=>({gain:{value:0},connect:()=>calls.push('master-connect')})};
  return {ctx,calls,resolve:()=>{ctx.state='running';resolve();}};
}
test('WebKit output is primed before resume resolves, including after an interruption',async()=>{
  const f=audioContext(),promise=activateAudioContext(f.ctx as unknown as AudioContext);
  assert.deepEqual(f.calls,['resume','connect','unlock']);f.resolve();await promise;
});
test('audio initialization requests playback and avoids reconnecting the master on repeated play',async()=>{
  const f=audioContext(),audio=new MorseAudio();audio.context=f.ctx as unknown as AudioContext;
  const first=audio.init(audioDefaults);f.resolve();await first;await audio.init(audioDefaults);
  assert.equal(f.calls.filter(c=>c==='master-connect').length,1);
  assert.equal(f.calls.filter(c=>c==='unlock').length,2);
});
test('resolved resume without running output is reported instead of silently playing',async()=>{
  const f=audioContext();f.ctx.resume=()=>Promise.resolve();await assert.rejects(activateAudioContext(f.ctx as unknown as AudioContext),/приостановлено/);
});
