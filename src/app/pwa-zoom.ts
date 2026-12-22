/** Keep an installed trainer at its layout scale while preserving one-finger scrolling. */
export function installPwaZoomGuard(host:Pick<Window,'matchMedia'|'navigator'>,doc:Document):()=>void {
  const display=host.matchMedia('(display-mode: standalone)');
  const viewport=doc.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  const original=viewport?.getAttribute('content')||'width=device-width, initial-scale=1';
  const standalone=()=>display.matches||(host.navigator as Navigator & {standalone?:boolean}).standalone===true;
  const update=()=>{
    const installed=standalone();
    doc.documentElement.classList.toggle('standalone-app',installed);
    viewport?.setAttribute('content',installed?'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover':original);
  };
  const guard=(event:Event)=>{
    if(!standalone())return;
    const pinch=event.type.startsWith('gesture')||((event as TouchEvent).touches?.length||0)>1;
    if(pinch||(event.type==='wheel'&&(event as WheelEvent).ctrlKey))event.preventDefault();
  };
  const events=['gesturestart','gesturechange','gestureend','touchstart','touchmove','wheel'];
  for(const name of events)doc.addEventListener(name,guard,{capture:true,passive:false});
  display.addEventListener('change',update);
  update();
  return ()=>{
    for(const name of events)doc.removeEventListener(name,guard,{capture:true});
    display.removeEventListener('change',update);
    doc.documentElement.classList.remove('standalone-app');
    viewport?.setAttribute('content',original);
  };
}
