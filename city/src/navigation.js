;(()=>{
 const {graph,dist,nearest,snap,segments,db}=Drive
 const point=q=>[q.x,q.z,q.y]
 // Directed A* with virtual start and finish on the selected segments.
 function route(start,end){
  const heap=[],cost=new Map(),before=new Map()
  const a=start.e,b=end.e,finish=point(end)
  const add=(p,d,prev)=>{
   if(d>=(cost.get(p[3])??Infinity))return
   cost.set(p[3],d);before.set(p[3],prev)
   const item={p,d,f:d+dist(p,finish)}
   let i=heap.length
   while(i>0){const j=(i-1)>>1;if(heap[j].f<=item.f)break;heap[i]=heap[j];i=j}
   heap[i]=item
  }
  if(a.way.dir<=0)add(a.a,start.t*a.l,null)
  if(a.way.dir>=0)add(a.b,(1-start.t)*a.l,null)
  let best=Infinity,tail=null
  if(a===b&&a.way.dir*(end.t-start.t)>=0)best=Math.abs(end.t-start.t)*a.l
  while(heap.length){
   const {p,d,f}=heap[0],last=heap.pop()
   if(f>=best)break
   if(heap.length){
    let i=0
    while(2*i+1<heap.length){
     let j=2*i+1
     if(heap[j+1]?.f<heap[j].f)j++
     if(last.f<=heap[j].f)break
     heap[i]=heap[j];i=j
    }
    heap[i]=last
   }
   if(cost.get(p[3])!==d)continue
   if(p[3]===b.a[3]&&b.way.dir>=0||p[3]===b.b[3]&&b.way.dir<=0){
    const total=d+dist(p,finish)
    if(total<best){best=total;tail=p}
   }
   for(const {to,e}of graph.get(p[3])||[])add(to,d+e.l,p)
  }
  if(!isFinite(best))return null
  const points=[finish]
  while(tail){points.push(tail);tail=before.get(tail[3])}
  points.push(point(start));points.reverse()
  const turns=[]
  for(let i=1;i<points.length-1;i++){
   const o=points[i],a=points[i-1],b=points[i+1]
   const d=Math.atan2(b[1]-o[1],b[0]-o[0])-Math.atan2(o[1]-a[1],o[0]-a[0])
   const t=Math.atan2(Math.sin(d),Math.cos(d))
   if(Math.abs(t)>.55&&dist(o,a)>.05&&dist(o,b)>.05)turns.push({i,text:Math.abs(t)>2.7?'Turn around':t>0?'Turn right':'Turn left'})
  }
  return {points,turns,length:best}
 }
 function target(p){
  const id=p.geometry==='line'?+p.source.split('/')[1]:null
  return snap(p.x,p.z,id)
 }
 function guide(car,p){
  const start=nearest(car.x,car.z,car.y)||snap(car.x,car.z),end=target(p),path=route(start,end)
  if(!path)return null
  const turn=path.turns[0]
  let m=0
  if(turn)for(let i=1;i<=turn.i;i++)m+=dist(path.points[i-1],path.points[i])
  const next=path.points.find(q=>dist(q,[car.x,car.z])>3)
  const back=next&&(next[0]-car.x)*Math.sin(car.a)-(next[1]-car.z)*Math.cos(car.a)<-1
  return {...path,end,offset:start.d,next:back?'Turn around':turn?.text||'Continue',meters:back?0:turn?m:path.length}
 }
 Object.assign(Drive,{route,guide,target})
})()
