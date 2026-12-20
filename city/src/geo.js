globalThis.Drive=(()=>{
 const db=CITY,{hypot,abs,min,max,floor}=Math
 const clamp=(v,l,h)=>max(l,min(h,v)), mix=(a,b,t)=>a+(b-a)*t
 const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
 function ground(x,z){
  if(!db.dem)return 0
  const u=clamp(x/50+126,0,251.99),v=clamp(z/50+126,0,251.99),i=floor(u)+253*floor(v),g=db.dem
  return mix(mix(g[i],g[i+1],u%1),mix(g[i+253],g[i+254],u%1),v%1)-311.55
 }
 const coords=(x,z)=>[db.origin[0]-z/db.scale[1],db.origin[1]+x/db.scale[0]]
 const grid=new Map(),graph=new Map(),segments=[],rail=[],solids=new Map(),omitted=[]
 const key=(x,z)=>floor(x/32)*10000+floor(z/32)
 const put=(m,k,o)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(o)}
 function index(m,o,x,z,u,v){
  for(let i=floor(x/32);i<=floor(u/32);i++)for(let j=floor(z/32);j<=floor(v/32);j++)put(m,i*10000+j,o)
 }
 const junctions=new Map(),piers=[]
 const around=(x,z)=>grid.get(key(x,z))||[]
 for(const way of [...db.roads,...db.rails,...db.walks]){
  const track=way.kind==='rail',road=way.kind&&!track
  let s=0,previous=null
  for(const p of way.p)p[2]+=ground(...p)
  for(let i=1;i<way.p.length;i++){
   const a=way.p[i-1],b=way.p[i],l=dist(a,b)
   if(l<.001)continue
   const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
   const e={way,a,b,l,dx,dz,s,angle:Math.atan2(dx,-dz),half:way.w/2}
   if(previous)e.prev={dx:previous.dx,dz:previous.dz}
   previous=e;s+=l
   if(!road){rail.push(e);continue}
   segments.push(e)
   index(grid,e,min(a[0],b[0])-10,min(a[1],b[1])-10,max(a[0],b[0])+10,max(a[1],b[1])+10)
   if(!way.restricted){
    if(way.dir>=0)put(graph,a[3],{to:b,e,dir:1})
    if(way.dir<=0)put(graph,b[3],{to:a,e,dir:-1})
   }
  }
 }
 // Leave openings at every shared at-grade junction, including sloping approach roads.
 const incidence=new Map()
 for(const e of segments)for(const p of [e.a,e.b])put(incidence,p[3],e)
 for(const [id,edges]of incidence){
  if(edges.length<3)continue
  const a=edges[0].a[3]===id?edges[0].a:edges[0].b
  junctions.set(id,{p:a,r:max(...edges.map(e=>e.half))})
 }
 for(const e of segments){
  const mid=[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2]
  if(abs(e.a[2]-ground(...e.a))<.01&&abs(e.b[2]-ground(...e.b))<.01)continue
  e.open=around(...mid).some(q=>[q.a,q.b].some(p=>junctions.has(p[3])&&abs(p[2]-(e.a[2]+e.b[2])/2)<.85&&dist(mid,p)<junctions.get(p[3]).r+3.4))
 }
 for(const e of segments){
  const t=Math.ceil(e.s/22)*22-e.s
  if(t>=e.l-.00001||e.open)continue
  const x=e.a[0]+e.dx*t,z=e.a[1]+e.dz*t,y=mix(e.a[2],e.b[2],t/e.l)
  if(y-ground(x,z)<=2)continue
  if(around(x,z).some(o=>{const p=project(o,x,z);return p.d<o.half+2&&p.y<y-1.2}))continue
  if(rail.some(o=>abs(o.a[0]-x)<15&&abs(o.a[1]-z)<15&&project(o,x,z).d<3.6))continue
  e.pier={x,y,z};piers.push(e.pier)
 }
 function project(e,x,z){
  const {a,b,l,dx,dz}=e,t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1),u=a[0]+t*l*dx,v=a[1]+t*l*dz
  return {x:u,z:v,y:mix(a[2],b[2],t),d:hypot(u-x,v-z),t,e}
 }
 function nearest(x,z,y=null,list=around(x,z),filter=null){
  let best=null,score=Infinity
  for(const e of list){
   if(e.way.restricted||filter&&!filter(e))continue
   const p=project(e,x,z),dy=y===null?0:abs(y-p.y)
   if(dy>1.2)continue
   const cost=p.d+dy*.55
   if(cost<score){best=p;score=cost}
  }
  return best
 }
 function snap(x,z,id){
  const list=around(x,z),q=nearest(x,z,null,list,id?e=>e.way.id===id:null)
  return q&&q.d<9?q:nearest(x,z,null,segments,id?e=>e.way.id===id:null)||nearest(x,z,null,segments)
 }
 function inside(x,z,p){
  let hit=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[i],[c,d]=p[j]
   if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
 }
 function overlaps(p){
  for(let j=0;j<p.length;j++){
   const a=p[j],b=p[(j+1)%p.length],n=Math.ceil(dist(a,b)/.65)||1
   for(let k=0;k<n;k++){
    const x=mix(a[0],b[0],k/n),z=mix(a[1],b[1],k/n)
    for(const e of around(x,z))if(project(e,x,z).d<e.half+.32)return true
   }
  }
  return false
 }
 for(const block of db.blocks){
  const {p,id}=block
  block.hidden=overlaps(p)
  if(block.hidden){omitted.push(id);continue}
  block.h ||= block.type==='industrial'?9:3.25*(1+id%3)
  const xs=p.map(a=>a[0]),zs=p.map(a=>a[1])
  block.base=min(...p.map(a=>ground(...a)))
  index(solids,block,min(...xs)-2,min(...zs)-2,max(...xs)+2,max(...zs)+2)
 }
 const building=(x,z,y)=>(solids.get(key(x,z))||[]).some(b=>y<b.base+b.h+.4&&inside(x,z,b.p))
 const water=(x,z)=>db.water.some(p=>inside(x,z,p))
 // Surface selection is vertical as well as horizontal. A deck cannot capture a car below it.
 function surface(x,z,y){
  const q=nearest(x,z,y),base=ground(x,z)
  if(q&&q.d<=q.e.half+.15)return q
  if(abs(y-base)>.35)return null
  for(const e of around(x,z)){
   const p=project(e,x,z)
   if(p.d<=e.half+.2&&(e.way.restricted||p.y<base-.45||p.y>base+.4&&p.y<base+2.5))return null
  }
  return {x,z,y:base,d:0,e:null}
 }
 function occludes(x,z,y){
  const g=ground(x,z)
  if(building(x,z,y))return true
  let cut=false
  for(const e of around(x,z)){
   const q=project(e,x,z)
   if(q.d>e.half+.42)continue
   if(q.y<g-.1)cut=true
   if(y<q.y+.2&&y>q.y-1.1||e.way.grade<0&&y>g-.8&&y<g+.3)return true
   if(!e.open&&q.t>0&&q.t<1&&abs(q.d-e.half)<.36&&abs(q.y-g)>.5&&y>=q.y&&y<max(q.y+1,g))return true
  }
  return y<g+.2&&!cut
 }
 return {db,junctions,piers,ground,coords,dist,mix,clamp,around,segments,rail,graph,snap,nearest,project,inside,building,water,omitted,surface,occludes}
})()
