import {afterEach,describe,it,expect,vi} from 'vitest';
import {KeyboardInput} from '../src/engine/input';
afterEach(()=>vi.unstubAllGlobals());
function keyboard(johnny=true){
 const handlers=new Map<string,(e:any)=>void>();let padHeld:number[]=[];let connected=true;
 vi.stubGlobal('window',{addEventListener:(name:string,f:(e:any)=>void)=>handlers.set(name,f)});
 vi.stubGlobal('HTMLElement',class{});
 vi.stubGlobal('navigator',{getGamepads:()=>connected?[{index:0,id:'Standard USB',connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:padHeld.includes(i)}))}]:[]});
 const input=new KeyboardInput({johnny:()=>johnny,gamepad:true});input.sample();
 const key=(code:string,down=true,repeat=false)=>handlers.get(down?'keydown':'keyup')!({code,repeat,preventDefault(){}});
 return{input,key,hold:(n:number[])=>padHeld=n,blur:()=>handlers.get('blur')!({}),disconnect:()=>connected=false};
}
describe('Johnny physical partner modifier across keyboard and standard USB mapper',()=>{
 it('a standard controller supplies back plus K/L together for the paid defensive chord',()=>{
  const q=keyboard();q.hold([14,2,3]);const i=q.input.sample();expect(i.direction).toBe(-1);expect(i.pressed).toEqual(expect.arrayContaining(['medium','heavy']));
 });
 it('holding T produces one press edge and a separate held flag, released on keyup/blur',()=>{
  const q=keyboard();q.key('KeyT');expect(q.input.sample()).toMatchObject({tauntHeld:true,pressed:['taunt']});q.key('KeyT',true,true);
  expect(q.input.sample()).toMatchObject({tauntHeld:true,pressed:[]});q.key('KeyT',false);expect(q.input.sample().tauntHeld).not.toBe(true);
  q.key('KeyT');q.blur();expect(q.input.sample().tauntHeld).not.toBe(true);
 });
 it('keyboard T can modify a controller attack; controller T can modify a keyboard attack',()=>{
  const q=keyboard();q.key('KeyT');q.input.sample();q.hold([2]);expect(q.input.sample()).toMatchObject({tauntHeld:true,pressed:['medium']});
  q.key('KeyT',false);q.hold([]);q.input.sample();q.hold([6]);q.input.sample();q.key('KeyJ');expect(q.input.sample()).toMatchObject({tauntHeld:true,nailHeld:true,pressed:['light']});
 });
 it('a disconnected or focus-reset pad must release its modifier before it can resume',()=>{
  const q=keyboard();q.hold([6]);expect(q.input.sample().tauntHeld).toBe(true);q.blur();expect(q.input.sample().tauntHeld).not.toBe(true);
  q.hold([]);q.input.sample();q.hold([6]);expect(q.input.sample().tauntHeld).toBe(true);q.disconnect();expect(q.input.sample().tauntHeld).not.toBe(true);
 });
 it('other characters retain the usual taunt edge without Johnny-only flags',()=>{
  const q=keyboard(false);q.key('KeyT');const f=q.input.sample();expect(f.pressed).toEqual(['taunt']);expect(f.tauntHeld).toBeUndefined();expect(f.nailHeld).toBeUndefined();
 });
});
