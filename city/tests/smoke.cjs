// Real scene, simulation and event handlers. Only the browser, canvas and GPU are stubbed.
const fs=require('node:fs'),assert=require('node:assert/strict')
const nodes={},context=new Proxy({createRadialGradient:()=>({addColorStop(){}}),measureText:t=>({width:t.length*7})},{get:(o,k)=>o[k]??(()=>{})})
function element(id){
 return {id,style:{},hidden:false,children:[],classList:{add(){},remove(){}},append(b){this.children.push(b)},add(){},replaceChildren(){this.children=[]},blur(){},querySelector(){return null},getContext(){return context},value:'',click(){this.onclick()},setPointerCapture(){}}
}
const html=fs.readFileSync('index.html','utf8')
for(const m of html.matchAll(/id="([^"]+)"([^>]*)>/g)){
 const el=nodes[m[1]]=element(m[1]);el.hidden=m[2].includes('hidden')
}
const noop=()=>{}
let scene,camera,frame,t=1000
Object.assign(globalThis,{window:globalThis,Option:class{},innerWidth:1280,innerHeight:720,devicePixelRatio:1,document:{createElement:element,getElementById:id=>nodes[id],querySelectorAll:()=>[]},requestAnimationFrame:f=>frame=f})
if(!globalThis.navigator)globalThis.navigator={}
for(const [,src] of html.matchAll(/<script src="([^"]+)"/g)){
 if(src==='vendor/three.js'){
  globalThis.THREE={...require('../'+src),WebGLRenderer:class{
   shadowMap={};setSize(){}setPixelRatio(){}info={render:{calls:0}}
   render(s,c){scene=s;camera=c;s.updateMatrixWorld();c.updateMatrixWorld()}
  }}
 }else require('../'+src)
}
function advance(n){for(let i=0;i<n;i++)frame(t+=1000/60)}
advance(45)
assert(nodes.boot.hidden)
assert(scene.children.length>50)
let meshes=0,instances=0
scene.traverse(o=>{
 if(o.isMesh){meshes++;instances+=o.count||1;assert(o.matrixWorld.elements.every(Number.isFinite));assert(o.geometry.attributes.position.array.every(Number.isFinite));if(o.instanceMatrix)assert(o.instanceMatrix.array.every(Number.isFinite))}
})
console.log({meshes,instances,camera:camera.position.toArray()})
if(process.env.VIEW)require(process.env.VIEW)(scene,camera)
const key=(k,up=false)=>globalThis[up?'onkeyup':'onkeydown']({key:k,preventDefault:noop})
key('w');advance(180);key('w',true)
assert(+nodes.speed.textContent>15)
console.log('accelerated to',nodes.speed.textContent)
for(let i=0;i<5;i++){nodes.cam.click();advance(8)}
key('m');advance(1)
assert(!nodes.atlas.hidden)
nodes.search.value='Chakaliya';nodes.search.oninput()
assert.equal(nodes.results.children.length,1)
nodes.results.children[0].click();advance(1);nodes.navigate.click();advance(1)
assert(nodes.atlas.hidden&&!nodes.gps.hidden&&!nodes.hud.hidden)
console.log(nodes.turn.textContent,nodes.remain.textContent)
key('escape');assert(!nodes.menu.hidden)
for(const q of [0,2,3,1]){nodes.quality.selectedIndex=q;nodes.quality.oninput()}
nodes.weather.value='Rain';nodes.weather.oninput();nodes.resume.click();advance(12)
nodes.map.click();nodes.travel.click();advance(10)
assert(nodes.atlas.hidden&&!nodes.hud.hidden)
if(process.env.VIEW)require(process.env.VIEW)(scene,camera,'under')
nodes.map.click();nodes.tour.click();advance(5)
assert(nodes.atlas.hidden&&!nodes.gps.hidden)
nodes.map.click();nodes.clear.click();nodes.closeMap.click();advance(2)
assert(nodes.gps.hidden)
key('r');advance(4)
console.log('Scene and UI smoke checks passed, no GPU or browser involved.')
const gateScene=new THREE.Scene(),simulation=Drive.traffic(gateScene,{quality:0,time:16,traffic:true})
const car=Drive.vehicle()
car.x=-965;car.z=-1090;car.y=0
let closed=false,opened=false
for(let i=0;i<1500;i++){
 simulation.update(.1,car)
 const g=simulation.gates[0]
 if(g.open<.1){
  closed=true
  const x=g.p[0]+g.e.dx*16,z=g.p[1]+g.e.dz*16
  assert(simulation.blocked(x,z,0,0,car))
 }
 if(closed&&g.open===1){opened=true;break}
}
console.log('Gate groups',simulation.gates.length,'closed and reopened',closed,opened)
assert(closed&&opened)
nodes.map.click();nodes.search.value='22.8439654, 74.2522069';nodes.search.oninput()
assert.equal(nodes.results.children.length,1)
nodes.results.children[0].click();advance(1);nodes.zoomIn.click();nodes.orient.click();nodes.theme.click()
innerWidth=390;innerHeight=844;onresize();advance(1)
assert.equal(nodes.big.width,390)
nodes.closeMap.click();advance(1)
assert(!nodes.hud.hidden)
console.log('Coordinate search, heading-up, zoom, theme and mobile canvas size passed')
