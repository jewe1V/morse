import {test} from 'node:test';
import assert from 'node:assert/strict';
import {installPwaZoomGuard} from '../src/app/pwa-zoom.ts';

function fixture(installed=false,ios=false){
  const doc=new EventTarget(),display=Object.assign(new EventTarget(),{matches:installed});
  let content='width=device-width, initial-scale=1, viewport-fit=cover';
  const classes=new Set<string>();
  Object.assign(doc,{querySelector:()=>({getAttribute:()=>content,setAttribute:(_name:string,value:string)=>content=value}),documentElement:{classList:{toggle:(name:string,value:boolean)=>value?classes.add(name):classes.delete(name),remove:(name:string)=>classes.delete(name)}}});
  const host={matchMedia:()=>display,navigator:{standalone:ios}};
  const cleanup=installPwaZoomGuard(host as unknown as Window,doc as unknown as Document);
  const send=(name:string,properties={})=>{const e=new Event(name,{cancelable:true});Object.assign(e,properties);doc.dispatchEvent(e);return e.defaultPrevented;};
  return {send,display,cleanup,content:()=>content,classes};
}
test('installed PWA blocks pinch and zoom-wheel, but permits scrolling and ordinary wheel',()=>{
  const f=fixture(true);
  assert.ok(f.content().includes('user-scalable=no'));
  assert.ok(f.classes.has('standalone-app'));
  assert.equal(f.send('touchstart',{touches:[{},{}]}),true);
  assert.equal(f.send('touchmove',{touches:[{},{}]}),true);
  assert.equal(f.send('gesturestart'),true);
  assert.equal(f.send('gesturechange'),true);
  assert.equal(f.send('wheel',{ctrlKey:true}),true);
  assert.equal(f.send('touchmove',{touches:[{}]}),false);
  assert.equal(f.send('wheel',{ctrlKey:false}),false);
  f.cleanup();
  assert.equal(f.send('gesturestart'),false);
  assert.ok(!f.content().includes('user-scalable=no'));
});
test('ordinary browser preserves zoom and responds to entering and leaving standalone mode',()=>{
  const f=fixture();
  assert.equal(f.send('touchmove',{touches:[{},{}]}),false);
  assert.ok(!f.content().includes('user-scalable=no'));
  f.display.matches=true;f.display.dispatchEvent(new Event('change'));
  assert.equal(f.send('gesturechange'),true);
  f.display.matches=false;f.display.dispatchEvent(new Event('change'));
  assert.equal(f.send('gesturechange'),false);
  assert.ok(!f.classes.has('standalone-app'));
  f.cleanup();
});
test('iOS standalone flag activates the guard even without standalone media query',()=>{
  const f=fixture(false,true);assert.equal(f.send('gesturestart'),true);f.cleanup();
});
