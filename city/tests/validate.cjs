const assert=require('node:assert/strict'),t0=performance.now()
for(const f of ['data/city','src/geo','src/navigation','src/vehicle'])require('../'+f+'.js')
const {db,segments,graph,dist,project,rail,vehicle,step,tick,route,target,snap,surface,building,guide,recover}=Drive
const {abs,hypot,max,min}=Math
const byName=name=>db.places.find(p=>p.name===name)
const road=id=>db.roads.find(r=>r.id===id)
const ids=new Map()
let maximum=0,bad=[],len=0
for(const e of segments){
 const {a,b,l,way:r}=e
 assert(l>0&&l<7.1)
 len+=l
 for(const p of [a,b]){
  if(ids.has(p[3]))assert.deepEqual(p,ids.get(p[3]))
  ids.set(p[3],p)
 }
 const edge=(p,q)=>(graph.get(p[3])||[]).some(k=>k.e===e&&k.to[3]===q[3])
 assert.equal(edge(a,b),!r.restricted&&r.dir>=0)
 assert.equal(edge(b,a),!r.restricted&&r.dir<=0)
 const slope=abs(a[2]-b[2])/l
 maximum=max(maximum,slope)
 if(r.restricted)continue
 for(const t of [.1,.5,.9]){
  const x=a[0]+e.dx*l*t,z=a[1]+e.dz*l*t,y=Drive.mix(a[2],b[2],t),sample=surface(x,z,y)
  if(!sample?.e||abs(y-sample.y)>.05||building(x,z,y+.4))bad.push([r.id,x,z,y])
 }
}
console.log('Index + edge checks (ms)',(performance.now()-t0).toFixed(1))
console.log({len,edges:segments.length,nodes:ids.size,maximum,hidden:Drive.omitted.length,roadConflicts:bad.length,oneway:db.roads.filter(r=>r.dir).length,restricted:db.roads.filter(r=>r.restricted).length})
console.log('bridge/tunnel ways',...['roads','rails'].map(k=>[db[k].filter(r=>r.grade===1).length,db[k].filter(r=>r.grade===-1).length]))
assert.deepEqual(bad.slice(0,3),[])
const crossings=[]
for(const e of [...rail.filter(e=>e.way.kind==='rail'),...segments]){
 for(const q of Drive.around(...e.a)){
  if(q.way===e.way||e.way.kind!=='rail'&&q.way.id<e.way.id)continue
  const det=e.dx*q.dz-e.dz*q.dx
  if(abs(det)<1e-6)continue
  const u=q.a[0]-e.a[0],v=q.a[1]-e.a[1],s=(u*q.dz-v*q.dx)/det,t=(u*e.dz-v*e.dx)/det
  if(s<.0001||t<.0001||s>=e.l-.0001||t>=q.l-.0001)continue
  const X=e.a[0]+e.dx*s,Z=e.a[1]+e.dz*s
  const y1=project(e,X,Z).y,y2=project(q,X,Z).y
  crossings.push({upper:y1>y2?e.way.id:q.way.id,lower:y1>y2?q.way.id:e.way.id,X,Z,delta:abs(y1-y2)})
  if(e.way.kind!=='rail'){
   assert.equal(surface(X,Z,y1)?.e?.way.id,e.way.id)
   assert.equal(surface(X,Z,y2)?.e?.way.id,q.way.id)
  }
 }
}
console.log('non-node crossings',crossings.length,'low clearance',crossings.filter(p=>p.delta<4.8))
assert(crossings.every(p=>p.delta>=4.8))
assert(crossings.some(p=>p.upper===216933076&&p.delta>6))
assert(crossings.some(p=>p.lower===632538368&&p.delta>=5.5))
assert(crossings.some(p=>p.upper===635226370&&p.delta>5))
const runs=[
 ['Dahod Railway Station','Government Engineering College'],['Chab Talav','Bus station · central'],
 ['Dahod · centre','St. Mary’s School'],['Chakaliya Road underbridge','Jhalod Road overbridge'],
 ['Sports Complex, Dahod','Dahod Railway Station'],['Rentiya station','Dhamarda station']
]
for(const [from,to]of runs){
 const a=target(byName(from)),b=target(byName(to)),r=route(a,b)
 assert(r,'Unreachable '+from+' to '+to)
 let l=0
 for(let i=1;i<r.points.length;i++){
  const p=r.points[i-1],q=r.points[i];l+=dist(p,q)
  if(i>1&&i<r.points.length-1)assert(graph.get(p[3])?.some(v=>v.to[3]===q[3]))
 }
 assert(abs(l-r.length)<.001)
 console.log(from,'→',to,Math.round(r.length),'m',r.turns.length,'turns')
}
const c=vehicle()
let times=[],unreachable=[]
for(const p of db.places){
 const start=performance.now(),r=guide(c,p)
 times.push(performance.now()-start)
 if(!r)unreachable.push(p.name)
}
times.sort((a,b)=>a-b)
console.log('unreachable',unreachable,'route med/p95 ms',times[times.length>>1].toFixed(2),times[Math.floor(.95*times.length)].toFixed(2))
const control={gas:1,reverse:0,steer:0}
function replay(fps){
 const c=vehicle()
 let acc=0
 for(let i=0;i<fps*5;i++){
  acc+=1/fps
  while(acc+1e-12>=step){tick(c,{...control,steer:i>=fps*2&&i<fps*3?.014:0});acc-=step}
 }
 return c
}
const ref=replay(30)
for(const f of [60,90,120,144])assert.deepEqual(replay(f),ref)
assert(ref.v>12&&ref.y>6)
for(let i=0;i<500;i++)tick(ref,{gas:0,reverse:1,steer:0})
assert(ref.v<0)
console.log('30/60/90/120/144 Hz, acceleration, reverse passed')
for(const id of [216933076,632538368,635226370,632538370,566631566,975136927]){
 const r=road(id)
 if(!r)continue
 const car=vehicle(),p=r.p
 recover(car,snap(...p[0].slice(0,2),id),Math.atan2(p[1][0]-p[0][0],p[0][1]-p[1][1]))
 let j=1
 for(let k=0;k<250*120&&j<p.length;k++){
  while(j<p.length&&hypot(p[j][0]-car.x,p[j][1]-car.z)<4.5)j++
  if(j===p.length)break
  const angle=Math.atan2(p[j][0]-car.x,car.z-p[j][1])
  const steer=Drive.clamp(Drive.diff(angle,car.a)*2.6,-1,1)
  tick(car,{gas:car.v<5?1:0,reverse:0,steer})
 }
 assert.equal(j,p.length,'Drive traversal '+id)
 console.log('drive',id,'progress',j,'/',p.length,'distance',car.distance.toFixed(0),'last',car.x.toFixed(1),car.z.toFixed(1))
}
const start=performance.now()
for(let j=0;j<100;j++)replay(60)
console.log('60000 ticks in ms',(performance.now()-start).toFixed(1))
for(const [from,to]of [
 [[-450,-706],[-745,-1310]],[[653,-665],[688,-979]],[[656,1645],[683,1260]]
]){
 const start=snap(...from),end=snap(...to),R=route(start,end),car=vehicle()
 const p=R.points
 recover(car,start,Math.atan2(p[1][0]-p[0][0],p[0][1]-p[1][1]))
 let j=1,low=car.y,high=car.y
 for(let k=0;k<Math.ceil(R.length/3+15)*120&&j<p.length;k++){
  while(j<p.length&&hypot(p[j][0]-car.x,p[j][1]-car.z)<4.5)j++
  if(j===p.length)break
  const angle=Math.atan2(p[j][0]-car.x,car.z-p[j][1])
  tick(car,{gas:car.v<5?1:0,reverse:0,steer:Drive.clamp(Drive.diff(angle,car.a)*2.6,-1,1)})
  low=min(low,car.y);high=max(high,car.y)
 }
 assert.equal(j,p.length)
 assert.equal(car.y,0)
 assert(high-low>=5.5)
 console.log('Approach',from,to,'progress',j,p.length,'height',low,high,'end',car.x,car.z,car.y)
}
const fs=require('node:fs')
if(fs.existsSync('../Dahod-Drive.html')){
 const original=JSON.parse(fs.readFileSync('../Dahod-Drive.html','utf8').split('const DATA=')[1].split(';')[0])[0]
 const missed=[]
 for(const [,p]of original)for(const [u,v]of p){
  const x=u/102630*db.scale[0],z=v/110750*db.scale[1]
  if(!Drive.around(x,z).some(e=>project(e,x,z).d<.3))missed.push([x,z])
 }
 console.log('Old road points >30 cm from a new centreline',missed.length,'of',original.reduce((s,r)=>s+r[1].length,0))
}
console.log('Routable metres',segments.filter(e=>!e.way.restricted).reduce((l,e)=>l+e.l,0))
console.log('Road-to-road and road-to-rail separations',crossings.length,Math.min(...crossings.map(o=>o.delta)))
// Underpass line-of-sight regression. An adjoining segment's end cap is not a wall.
const under=vehicle()
recover(under,target(byName('Chakaliya Road underbridge')))
for(let d=.45;d<8;d+=.32){
 assert(!Drive.occludes(under.x-Math.sin(under.a)*d,under.z+Math.cos(under.a)*d,under.y+1.16+d*.29))
}
for(const e of segments.filter(e=>e.way.restricted)){
 assert(!(graph.get(e.a[3])||[]).some(v=>v.e===e))
}
assert(!surface(-625,-965,3.5))
const barrier=vehicle()
for(let i=0;i<400;i++)tick(barrier,{gas:1,reverse:0,steer:1})
assert.equal(barrier.y,7);assert(barrier.impact>0)
console.log('Underbridge sight line, road access and deck barrier checks passed')
