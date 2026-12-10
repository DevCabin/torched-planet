'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const assert=require('node:assert/strict');
const repo=join(__dirname,'..');

function boot(){
  const read=path=>readFileSync(join(repo,path),'utf8');
  class Event {
    constructor(type,options={}){Object.assign(this,options);this.type=type;}
    preventDefault(){this.defaultPrevented=true;}
  }
  function element(tag='div'){
    const listeners={},classes=new Set(),styles=new Map();
    const el={tag,children:[],textContent:'',value:'',disabled:false,open:false,dataset:{},
      classList:{toggle(name,on){if(on)classes.add(name);else classes.delete(name);}},
      style:{setProperty:(k,v)=>styles.set(k,v),getPropertyValue:k=>styles.get(k)},
      addEventListener(k,fn){(listeners[k]??=[]).push(fn);},
      dispatchEvent(event){event.target??=el;for(const fn of listeners[event.type]??[])fn(event);},
      click(){if(!this.disabled)this.onclick?.(new Event('click',{target:this}));},
      append(...nodes){this.children.push(...nodes);},appendChild(node){this.append(node);return node;},
      replaceChildren(...nodes){this.children=nodes;},
      querySelectorAll(q){return this.children.flatMap(n=>typeof n==='object'?[...(n.tag===q?[n]:[]),...n.querySelectorAll(q)]:[]);},
      querySelector(q){return this.querySelectorAll(q)[0]??null;},
      showModal(){this.open=true;},close(){this.open=false;},
      focus(){},closest(){return tag==='button'?this:null;},setAttribute(){},setPointerCapture(){},remove(){this.removed=true;}
    };
    return el;
  }
  const html=read('index.html');
  const nodes=Object.fromEntries([...html.matchAll(/<(\w+)[^>]*? id="([^"]+)"/g)].map(([,tag,id])=>[id,element(tag)]));
  const hold=[...html.matchAll(/data-hold="([^"]+)"/g)].map(([,name])=>Object.assign(element('button'),{dataset:{hold:name}}));
  const win=element(),body=element('body');
  const ctx=new Proxy({}, {get:(object,key)=>object[key]??(()=>({addColorStop(){}}))});
  nodes.battle.getContext=()=>ctx;nodes.battle.toDataURL=()=> 'mock-pixels';
  const document={createElement:element,body,documentElement:element(),getElementById:id=>nodes[id]??body.children.find(el=>el.id===id)??null,
    addEventListener(){},querySelectorAll(selector){
      if(selector==='[data-hold]')return hold;
      if(selector==='.fs')return [nodes.fullscreen,nodes['fullscreen-rail']].filter(e=>!e.removed);
      return [];
    },
    querySelector(selector){return hold.find(e=>selector==='[data-hold="'+e.dataset.hold+'"]')??null;}
  };
  const context=vm.createContext({document,window:win,requestAnimationFrame(){},KeyboardEvent:Event,PointerEvent:Event,
    Option:class{constructor(text,value){Object.assign(this,element('option'),{textContent:text,value});}}});
  const run=js=>vm.runInContext(js,context);
  run(read('game.js'));
  return {nodes,hold,run,smoke(){run(read('tools/drive.js'));win.dispatchEvent(new Event('load'));return JSON.parse(document.getElementById('result').textContent.slice(7));}};
}

test('the first screen offers both modes, then the original solo smoke suite passes',()=>{
  const h=boot(),n=h.nodes;
  assert.equal(n['mode-menu'].open,true);
  assert.equal(n.shop.open,false);
  assert.equal(n['resume-match'].hidden,true);
  assert.equal(n.fire.disabled,true);
  const r=h.smoke();
  assert.deepEqual(r.errors,[]);
  assert.equal(r.checks.length>=35,true);
  assert.deepEqual(r.checks.filter(c=>!c.pass),[]);
});

test('local turns hand off the actual controls, reserves, power markers and depot bank',()=>{
  const {nodes:n,hold,run}=boot();
  n['pick-local'].click();
  assert.equal(n['mode-menu'].open,false);
  assert.equal(n['shop-title'].textContent,'Pass to Player 1');
  assert.equal(n['shop-cash'].textContent,'$75');
  const shield=n.catalog.querySelectorAll('button').find(b=>b.item.id==='medium');
  assert.equal(shield.disabled,true);
  const fuelTank=run('tanks[1].fuel');
  n.deploy.click();
  run('tanks[0].power=3; tanks[0].angle=55; updateHud()');
  n.weapon.value='large';n.weapon.onchange();
  n.fire.click();
  assert.equal(run('phase'), 'flight');
  n.fire.click();
  assert.equal(run('tanks[0].ammo.large'), 2);
  run('for(let i=0;i<4800&&phase==="flight";i++)update(STEP)');
  assert.equal(run('phase'),'shop');
  assert.equal(run('active'),1);
  assert.equal(run('round'),1);
  assert.equal(n['shop-title'].textContent,'Pass to Player 2');
  assert.equal(n.weapon.value,'basic');
  assert.equal(n['power-mark'].style.getPropertyValue('--at'),'0%');
  const weak=n.catalog.querySelectorAll('button').find(b=>b.item.id==='large');
  weak.click();
  assert.equal(run('tanks[1].ammo.large'),4);
  assert.equal(run('tanks[0].ammo.large'),2);
  assert.equal(run('tanks[1].cash'),40);
  assert.equal(run('tanks[1].fuel'),fuelTank);
  n.deploy.click();
  assert.equal(n.fire.disabled,false);
  assert.equal(n['local-turn'].textContent,'PLAYER 2 · YOUR TURN');
  run('window.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowDown",code:"ArrowDown"}))');
  assert.equal(run('tanks[1].power'),62);
  assert.equal(run('tanks[0].power'),3);
  const b=hold.find(el=>el.dataset.hold==='arrowup');
  b.dispatchEvent({type:'pointerdown',pointerId:8,preventDefault(){}});
  b.dispatchEvent({type:'pointerup',pointerId:8});
  assert.equal(run('tanks[1].power'),63);
  run('tanks[1].power=3; updateHud()');
  n.fire.click();
  run('for(let i=0;i<4800&&phase==="flight";i++)update(STEP)');
  assert.equal(run('phase'),'shop');
  assert.equal(run('active'),0);
  assert.equal(run('round'),2);
  assert.equal(n.weapon.value,'large');
  assert.equal(n['power-mark'].style.getPropertyValue('--at'),'3%');
});

test('local results score both sides and draws, alternate first shots, and offer a rematch',()=>{
  const {nodes:n,run}=boot();n['pick-local'].click();
  const outcome=survivor=>{
    n.deploy.click();n.fire.click();
    run('tanks.forEach((tank,i)=>tank.alive=i==='+survivor+'); finishShot()');
  };
  outcome(-1);
  assert.equal(n['duel-title'].textContent,'Draw. No point awarded.');
  assert.equal(run('matchScores.join()'),'0,0');
  n['next-duel'].click();
  assert.equal(run('active'),1);
  outcome(1);assert.equal(run('matchScores.join()'),'0,1');
  n['next-duel'].click();assert.equal(run('active'),0);
  assert.equal(run('tanks[0].cash'),run('tanks[1].cash'));
  outcome(1);n['next-duel'].click();outcome(1);
  assert.equal(n['duel-title'].textContent,'Player 2 wins the match!');
  assert.equal(n['next-duel'].textContent,'Rematch →');
  n['next-duel'].click();
  assert.equal(run('matchScores.join()'),'0,0');
  assert.equal(run('level'),1);
  assert.equal(run('active'),0);
});

test('opening the selector pauses a shot and Resume returns to the same state',()=>{
  const {nodes:n,run}=boot();n['pick-local'].click();n.deploy.click();n.fire.click();
  const original=run('shells[0].x');
  n.modes.click();assert.equal(n['resume-match'].hidden,false);
  run('update(STEP)');assert.equal(run('shells[0].x'),original);
  n['resume-match'].click();
  run('update(STEP)');assert.notEqual(run('shells[0].x'),original);
  n.modes.click();n['pick-solo'].click();
  assert.equal(n['matchline'].hidden,true);
  assert.equal(n['shop-title'].textContent,'Supply depot');
  assert.equal(run('tanks[1].cash'),40);
});
