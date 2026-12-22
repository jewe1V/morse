interface PlaybackNavigator {audioSession?:{type:string}}

/** WebKit otherwise treats Web Audio as ambient sound, including in an installed PWA. */
export function selectPlaybackSession(host:PlaybackNavigator):void {
  try {if(host.audioSession)host.audioSession.type='playback';}catch{/* AudioSession is optional; do not prevent playback in other browsers. */}
}

/** Call synchronously from the user's play/key gesture, before awaiting anything. */
export async function activateAudioContext(context:AudioContext):Promise<void> {
  const resuming=context.resume();
  // Prime the WebKit output in the gesture itself, not in the resume promise callback.
  const unlock=context.createBufferSource();
  unlock.buffer=context.createBuffer(1,1,context.sampleRate);
  unlock.connect(context.destination);
  unlock.onended=()=>unlock.disconnect();
  unlock.start(0);
  let timeout:ReturnType<typeof setTimeout>|undefined;
  try {
    await Promise.race([resuming,new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Браузер не включил звук. Нажмите «Начать передачу» ещё раз.')),5000);})]);
    if(context.state!=='running')throw new Error('Воспроизведение звука приостановлено браузером. Нажмите передачу ещё раз.');
  }finally{clearTimeout(timeout);}
}
