// Offline compiler. Raw nodes remain the authoritative geometry and tag record.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const raw=JSON.parse(readFileSync('data/osm.json'))
if(raw.remark || raw.elements.some(e=>e.type==='relation' && e.tags?.type==='restriction'))throw Error('Incomplete export or new turn restrictions require review')
const db={date:raw.osm3s.timestamp_osm_base,origin:[22.8359,74.2557],roads:[],rails:[],water:[],streams:[],parks:[],blocks:[],platforms:[],places:[],gates:[],walks:[],signals:[]}
const [lat,lon]=db.origin, rad=Math.PI/180, e2=0.00669437999014, d=1-e2*Math.sin(lat*rad)**2
const [sx,sz]=db.scale=[6378137*rad*Math.cos(lat*rad)/Math.sqrt(d),6378137*rad*(1-e2)/d**1.5]
const round=v=>Math.round(v*100)/100
const xy=(a,b)=>[round((b-lon)*sx),round((lat-a)*sz)]
const nodes=new Map(),tags=new Map()
for(const o of raw.elements)if(o.type==='node'){
 nodes.set(o.id,[...xy(o.lat,o.lon),0,o.id])
 if(o.tags)tags.set(o.id,o.tags)
}
const widths={trunk:8,trunk_link:4.8,primary:7.5,secondary:7,tertiary:6.5,residential:4.7,service:3.8,unclassified:5,track:3}
const inBounds=([x,z])=>Math.max(Math.abs(x),Math.abs(z))<6085
function place(name,category,[x,z],source,status='OSM point',geometry='point'){
 db.places.push({name,category,x,z,lat:+(lat-z/sz).toFixed(7),lon:+(lon+x/sx).toFixed(7),source,status,geometry})
}
const portal='https://portal.dahodsmartcity.in/CitizenPortalApplication-Dahod/gu/node/118'
for(const [name,cat,a,b] of [['Dahod Railway Station','Rail',22.8439654,74.2522069],["St. Mary’s School",'Education',22.8467574,74.2518906],['Government Engineering College','Education',22.8553963,74.2417079],['Chab Talav','Water',22.8376442,74.2458734]])place(name,cat,xy(a,b),portal,'City portal point')
for(const [id,t]of tags){
 const p=nodes.get(id)
 if(!inBounds(p))continue
 if(t.railway==='level_crossing')db.gates.push(p)
 if(t.highway==='traffic_signals')db.signals.push(p)
 let name=t.name
 if(t.amenity==='bus_station')name??=id===1068857962?'Bus station · central':'Bus station · east'
 if(t.railway==='station')name=id===806585219?null:name+' station'
 if(t.place==='town')name='Dahod · centre'
 if(name)place(name,t.place?'Town':t.railway?'Rail':t.shop?'Shop':t.amenity==='bus_station'?'Bus':t.amenity==='place_of_worship'?'Worship':'Health',p,'node/'+id)
}
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const midpoint=p=>{
 let m=p.slice(1).reduce((s,v,i)=>s+length(v,p[i]),0)/2
 for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=length(a,b);if(l&&m<=l)return [round(a[0]+m*(b[0]-a[0])/l),round(a[1]+m*(b[1]-a[1])/l)];m-=l}
 return p[0]
}
const centre=p=>[0,1].map(k=>round(p.slice(1).reduce((s,a)=>s+a[k],0)/(p.length-1)))
const labels={216933076:'Jhalod Road overbridge',216933074:'Jhalod Road overbridge',632538368:'Chakaliya Road underbridge'}
// Intersect a segment with the play boundary. Never connect two clipped fragments.
let clipID=-10000000
function boundary(a,b){
 const f=Math.min(...[0,1].map(i=>b[i]===a[i]?Infinity:((b[i]>a[i]?6085:-6085)-a[i])/(b[i]-a[i])))
 return [round(a[0]+(b[0]-a[0])*f),round(a[1]+(b[1]-a[1])*f),0,--clipID]
}
for(const {id,type,nodes:ids,tags:t={}} of raw.elements){
 if(type!=='way')continue
 const points=ids.map(i=>nodes.get(i))
 if(points.some(a=>!a))throw Error('Missing node '+id)
 const pairs=points.map(p=>p.slice(0,2)), closed=ids[0]===ids.at(-1)
 if(closed&&points.some(inBounds)){
  const p=pairs.slice(0,-1)
  if(t.building)db.blocks.push({id,p,h:parseFloat(t.height)||Number(t['building:levels'])*3.2||0,type:t.building})
  if(t.natural==='water')db.water.push(p)
  if(t.leisure)db.parks.push({id,p,type:t.leisure})
  if(t.railway==='platform')db.platforms.push({id,p})
  if((t.name||t.leisure)&&!t.railway&&!t.highway)place(t.name||t.leisure.replaceAll('_',' '),t.leisure?'Recreation':'Place',centre(pairs),'way/'+id,'OSM area · centre estimated','polygon')
 }
 let line=[]
 function flush(){
  if(line.length<2)return
  const p=line.map(a=>[...a])
  if(t.highway in widths || t.railway==='rail'){
   const rail=t.railway==='rail',kind=rail?'rail':t.highway, lanes=+t.lanes||0
   const grade=t.bridge==='yes'?1:t.tunnel==='yes'?-1:0
   const restricted=['private','no'].includes(t.motorcar??t.motor_vehicle??t.vehicle??t.access)
   const dir=t.oneway==='-1'?-1:t.oneway==='yes'||t.junction==='roundabout'&&t.oneway!=='no'?1:0
   const w=rail?3:parseFloat(t.width)||(lanes?lanes*3.35+.6:dir&&kind!=='trunk'?4.1:widths[kind])
   const name=labels[id]||t.name||t.ref?.replaceAll(';',' / ')||''
   const way={id,p,w,kind,lanes,dir,restricted,name,grade,layer:+t.layer||0,bank:t.embankment==='yes',limit:parseFloat(t.maxspeed)||0}
   ;(rail?db.rails:db.roads).push(way)
   if(!rail&&(grade||t.name)&&id!==216933074)place(labels[id]||((name||kind)+' '+(grade>0?'bridge':grade<0?'underpass':'' )).trim(),grade?'Crossing':'Road',midpoint(p),'way/'+id,labels[id]?'OSM structure · local name inferred':'OSM way · descriptive label','line')
  }else if(['footway','steps'].includes(t.highway))db.walks.push({id,p,w:2,grade:t.bridge?1:0})
  if(['river','stream','ditch'].includes(t.waterway))db.streams.push({p,w:t.waterway==='river'?12:2.4})
 }
 for(let i=0;i<points.length;i++){
  const a=points[i],prev=points[i-1]
  if(inBounds(a)){
   if(prev&&!inBounds(prev))line.push(boundary(a,prev))
   line.push(a)
  }else if(line.length){
   line.push(boundary(prev,a));flush();line=[]
  }
 }
 flush()
}
// Densify without inventing intersections. Only equal node IDs join a graph.
// Propagate structure elevations along connected approaches, never by XY distance.
function grades(ways,rail=false){
 const graph=new Map(), seeds=new Map()
 for(const r of ways){
  const q=[r.p[0]]
  for(let j=1;j<r.p.length;j++){
   const a=r.p[j-1],b=r.p[j],steps=Math.ceil(length(a,b)/7)||1
   for(let k=1;k<steps;k++)q.push([round(a[0]+(b[0]-a[0])*k/steps),round(a[1]+(b[1]-a[1])*k/steps),0,--serial])
   q.push(b)
  }
  r.p=q
  const high=[216933074,216933076,635226370,975136927,1051732191].includes(r.id)
  const h=rail?([910261193,977995405].includes(r.id)?6:r.id===910261190?0:r.grade?1.15:r.bank?1:0):r.grade<0?-5.6:r.grade?high?7:1.35:0
  for(const [i,a] of q.entries()){
   if(!graph.has(a[3]))graph.set(a[3],[])
   if(h && Math.abs(seeds.get(a[3])||0)<Math.abs(h))seeds.set(a[3],h)
   if(i){const b=q[i-1],l=length(a,b);graph.get(a[3]).push([b[3],l]);graph.get(b[3]).push([a[3],l])}
  }
 }
 const heights=new Map()
 for(const H of new Set(seeds.values())){
  const dist=new Map(),queue=[]
  for(const [id,h]of seeds)if(h===H){queue.push(id);dist.set(id,0)}
  const radius=Math.abs(H)*18
  for(let j=0;j<queue.length;j++){
   const id=queue[j],t=dist.get(id)/radius,v=H*(1-t*t*(3-2*t))
   if(Math.abs(v)>Math.abs(heights.get(id)||0))heights.set(id,v)
   for(const [next,l]of graph.get(id)){
    const s=dist.get(id)+l
    if(s<radius&&s<(dist.get(next)??Infinity)){dist.set(next,s);queue.push(next)}
   }
  }
 }
 for(const r of ways)for(const a of r.p)a[2]=round(heights.get(a[3])||0)
}
let serial=0
grades(db.roads);grades(db.rails,true)
for(const a of db.walks)if(a.grade)for(const p of a.p)p[2]=6.7
// Optional local, big-endian 1° N22E074.hgt survey grid. Low-pass sample to suppress canopy noise.
if(existsSync('data/N22E074.hgt')){
 const bytes=readFileSync('data/N22E074.hgt'),size=Math.sqrt(bytes.length/2)
 if(![1201,3601].includes(size))throw Error('Invalid HGT')
 const grid=[]
 for(let z=-6300;z<=6300;z+=50)for(let x=-6300;x<=6300;x+=50){
  const i=Math.round((lon+x/sx-74)*(size-1)),j=Math.round((23-lat+z/sz)*(size-1))
  let total=0,count=0
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const h=bytes.readInt16BE(2*((j+a)*size+i+b));if(h!==-32768){total+=h;count++}
  }
  if(!count)throw Error('No elevation for '+x+' '+z)
  grid.push(round(total/count))
 }
 db.dem=grid
}
const onRoad=new Set(db.roads.filter(r=>!r.restricted).flatMap(r=>r.p.map(v=>v[3])))
const crossings=[]
for(const p of db.gates)if(onRoad.has(p[3])&&!crossings.some(g=>length(g,p)<28)){
 crossings.push(p)
 place('Railway level crossing '+crossings.length,'Rail',p,'node/'+p[3],'OSM crossing · gate simulated')
}
const features=db.places.map(({lon,lat,...properties})=>({type:'Feature',geometry:{type:'Point',coordinates:[lon,lat]},properties}))
writeFileSync('data/places.geojson',JSON.stringify({type:'FeatureCollection',features},null,1))
writeFileSync('data/city.js','globalThis.CITY='+JSON.stringify(db)+';\n')
console.log(Object.fromEntries(Object.entries(db).map(([k,v])=>[k,v.length??v])))
