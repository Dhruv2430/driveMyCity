;(()=>{
 const {db,graph,around,nearest,project,mix,clamp,cube,cyl,dist,damp,diff}=Drive
 const {min,max,hypot,sin,cos,PI,abs}=Math,T=THREE
 function traffic(scene,settings){
  const materials=new Map(),cars=[],peds=[],gates=[],train=[]
  const ink=0x202e37,glass=0x384c56,ivory=0xf5eada,yellow=0xf8b32c
  function part(parent,x,y,z,w,h,d,k,geo=cube){
   if(!materials.has(k))materials.set(k,new T.MeshLambertMaterial({color:k}))
   const o=new T.Mesh(geo,materials.get(k));o.position.set(x,y,z);o.scale.set(w,h,d)
   o.castShadow=true;parent.add(o);return o
  }
  function make(type,i){
   const o=new T.Group(),body=[0xf4f1e5,0xb84336,0x278b8a,0x758798,0xdaa04b,0x5686a6][i%6]
   const auto=type==='auto',large=type==='bus'||type==='truck',bike=['scooter','bike','cycle'].includes(type)
   const w=bike?.46:auto?1.38:large?2.18:1.78,d=bike?1.72:auto?2.55:large?7.25:3.92
   if(bike){
    part(o,0,.57,0,w,.33,1.3,body)
    part(o,0,1.07,0,.48,.7,.36,i%2?ivory:0xdd712c)
    part(o,0,1.59,0,.34,.36,.35,ink)
    part(o,0,1,-.56,.69,.08,.14,ink)
   }else{
    part(o,0,.68,0,w,.79,d,auto?0x147656:body)
    part(o,0,large?1.92:1.29,.04,w*.95,large?1.82:auto?.82:.65,large?d*.97:auto?2.45:2.5,glass)
    part(o,0,large?2.84:auto?1.78:1.62,.04,w,auto?.31:.12,large?d:2.56,auto?yellow:body)
    if(large)for(let j=-3;j<=3;j++)part(o,0,1.95,j,w,.0+1.85,.11,ivory)
    if(type==='truck')part(o,0,2.08,.97,2.25,2.36,5.57,0xa27049)
    for(const s of [-1,1]){
     part(o,w*.33*s,.83,d/2,.28,.12,.06,0xe73121)
     part(o,w*.33*s,.83,-d/2,.32,.15,.06,0xffedbb)
    }
   }
   for(const s of bike?[0]:[-1,1])for(const j of [-1,1]){
    const r=large?.46:.31
    part(o,s*w*.48,r,d*.32*j,r,.18,r,0x16191e,cyl).rotation.z=PI/2
   }
   o.visible=false;scene.add(o)
   return {o,type,d,w,v:0,large,bike,i}
  }
  const fleet=['auto','car','bike','car','scooter','bus','auto','cycle','truck']
  for(let i=0;i<27;i++)cars.push(make(fleet[i%fleet.length],i))
  function point(e,dir,t,w){
   const u=dir===1?t:e.l-t,S=e.way.dir?0:dir*max(0,min(e.half*.5,e.half-w/2-.14))
   return [e.a[0]+e.dx*u+e.dz*S,e.a[1]+e.dz*u-e.dx*S,mix(e.a[2],e.b[2],u/e.l)]
  }
  function clear(c,x,z,y,l){
   return !cars.some(b=>b!==c&&b.o.visible&&abs(b.y-y)<2&&hypot(x-b.x,z-b.z)<l+b.d/2)
  }
  function spawn(b,c){
   const angle=b.i*2.4+clock*.19,L=b.i<4?34+b.i*17:75+(b.i*37)%155
   const e=nearest(c.x+sin(angle)*L,c.z+cos(angle)*L,null,local,e=>e.way.w>=(b.large?6.8:b.bike?4:5.6)&&e.way.kind!=='track')?.e
   if(!e)return
   const dir=e.way.dir||(b.i%2?1:-1),[x,z,y]=point(e,dir,0,b.w)
   if(hypot(c.x-x,c.z-z)<26||!clear(b,x,z,y,b.d/2+6))return
   Object.assign(b,{e,dir,x,z,y,t:0,a:e.angle+(dir===1?0:PI),v:3,stuck:0})
   b.o.visible=true
  }
  const main=[227327471,977932990,977932993,977976815,227328493,227328486,227328494]
  const path=main.flatMap(id=>db.rails.find(r=>r.id===id)?.p||[])
  const lengths=[0]
  for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+dist(path[i],path[i-1]))
  let run=lengths[path.findIndex(p=>p[0]>-760)]||0

  const trains=8,period=lengths.at(-1)
  for(let coach=0;coach<6*trains;coach++){
   const i=coach%6
   const o=new T.Group()
   part(o,0,1.65,0,3,2.55,17,i?0x35648b:0xe08038)
   part(o,0,3.04,0,3.12,.32,17.2,ivory)
   part(o,0,1.34,0,3.05,.14,16.9,ivory)
   for(let k=-7;k<=7;k+=2)part(o,0,2.12,k,3.1,.77,1.35,ink)
   for(const k of [-5,5])part(o,0,.42,k,2.68,.75,3.2,ink)
   scene.add(o);train.push(o)
  }
  for(const p of db.gates){
   if(!graph.has(p[3])||gates.some(g=>dist(g.p,p)<28))continue
   const e=graph.get(p[3])[0].e,o=new T.Group()
   o.position.set(p[0],e.a[2],p[1]);o.rotation.y=-e.angle;scene.add(o)
   const arms=[]
   for(const s of [-1,1]){
    const arm=new T.Group();arm.position.set(s*(e.half+.25),1.15,s*16)
    part(o,arm.position.x,.62,arm.position.z,.25,1.28,.25,ink)
    for(let i=0;i<10;i++)part(arm,-s*(i+.5)*e.way.w/10,0,0,e.way.w/10,.14,.14,i%2?yellow:ink)
    o.add(arm);arms.push({arm,s})
   }
   gates.push({p,arms,e,open:1})
  }
  function gateHit(x,z){
   return gates.some(g=>{const X=x-g.p[0],Z=z-g.p[1];return g.open<.32&&abs(X*g.e.dz-Z*g.e.dx)<g.e.half+.3&&abs(abs(X*g.e.dx+Z*g.e.dz)-16)<1.4})
  }
  for(const r of db.walks.filter(r=>!r.grade&&r.p.length>1)){
   const o=new T.Group()
   part(o,0,1.12,0,.42,.75,.28,r.id%2?yellow:0x41988e)
   part(o,0,1.65,0,.3,.33,.31,0x915337)
   const legs=[-1,1].map(s=>part(o,s*.11,.4,0,.14,.8,.18,ink))
   scene.add(o);peds.push({o,r,legs})
  }
  // All moving props use the same two GPU batches. Retain logical transforms for animation.
  const actors=[...cars.map(b=>b.o),...train,...peds.map(p=>p.o)]
  const shapes=[cube,cyl].map(geo=>{
   const parts=[]
   for(const actor of actors){
    actor.traverse(mesh=>{if(mesh.geometry===geo)parts.push({actor,mesh})})
   }
   const batch=new T.InstancedMesh(geo,Drive.mats.props,parts.length)
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.frustumCulled=false
   batch.castShadow=batch.receiveShadow=true;scene.add(batch)
   return {parts,batch}
  })
  for(const actor of actors)scene.remove(actor)
  function submit(){
   for(const o of actors)if(o.visible)o.updateMatrixWorld()
   for(const {parts,batch}of shapes){
    let n=0
    for(const {actor,mesh}of parts)if(actor.visible){
     batch.setMatrixAt(n,mesh.matrixWorld);batch.setColorAt(n++,mesh.material.color)
    }
    batch.count=n;batch.instanceMatrix.needsUpdate=true
    if(batch.instanceColor)batch.instanceColor.needsUpdate=true
   }
  }
  let clock=0,local=[],loc=[1e5,0],previous=true
  const api={trainDistance:1e5,gates,cars,train,
   blocked(x,z,y,a,c){
    if(!settings.traffic)return false
    if(gateHit(x,z))return true
    if(train.some(o=>Math.abs(o.position.y-y)<2.5&&Math.hypot(o.position.x-x,o.position.z-z)<9&&Math.hypot(o.position.x-x,o.position.z-z)<Math.hypot(o.position.x-c.x,o.position.z-c.z)))return true
    return cars.some(b=>{
     if(!b.o.visible||abs(b.y-y)>1.7)return false
     const dx=b.x-x,dz=b.z-z
     return abs(dx*cos(a)+dz*sin(a))<.94+b.w/2&&abs(dx*sin(a)-dz*cos(a))<1.95+b.d/2&&hypot(dx,dz)<hypot(b.x-c.x,b.z-c.z)
    })
   },
   update(dt,c){
    clock+=dt
    if(!settings.traffic){
     if(previous){for(const b of [...cars,...peds])b.o.visible=false;for(const o of train)o.visible=false
      for(const g of gates)for(const {arm,s}of g.arms)arm.rotation.z=-s*1.5}
     api.trainDistance=1e5;previous=false;submit();return
    }
    previous=true
    if(hypot(c.x-loc[0],c.z-loc[1])>50){
     loc=[c.x,c.z];local=Drive.segments.filter(e=>abs(e.a[0]-c.x)<270&&abs(e.a[1]-c.z)<270)
    }
    run+=dt*15
    run%=period
    api.trainDistance=1e5
    for(const [i,o]of train.entries()){
     const d=(run+Math.floor(i/6)*period/trains-(i%6)*17.8+period)%period
     let j=1,k=lengths.length-1
     while(j<k){const m=(j+k)>>1;if(lengths[m]<d)j=m+1;else k=m}
     const a=path[j-1],b=path[j],f=(d-lengths[j-1])/(lengths[j]-lengths[j-1]||1)
     o.position.set(mix(a[0],b[0],f),mix(a[2],b[2],f),mix(a[1],b[1],f))
     o.rotation.y=-Math.atan2(b[0]-a[0],a[1]-b[1])
     const D=hypot(o.position.x-c.x,o.position.z-c.z);o.visible=D<550;api.trainDistance=min(api.trainDistance,D)
    }
    for(const g of gates){
     const closing=train.some(o=>hypot(o.position.x-g.p[0],o.position.z-g.p[1])<84)
     g.open=clamp(g.open+(closing?-1:1)*dt*.55,0,1)
     for(const {arm,s}of g.arms)arm.rotation.z=-s*g.open*1.5
    }
    for(const b of cars){
     if(b.i>=[8,15,21,27][settings.quality]||settings.time<5&&b.i>6){b.o.visible=false;continue}
     if(b.o.visible&&hypot(b.x-c.x,b.z-c.z)>295)b.o.visible=false
     if(!b.o.visible)spawn(b,c)
     if(!b.o.visible)continue
     const L=b.d/2+2+b.v*.58,dx=sin(b.a),dz=-cos(b.a)
     const near=(x,z,y,w,d)=>{
      const u=x-b.x,v=z-b.z,k=u*dx+v*dz
      return abs(y-b.y)<2&&k>0&&k<L+d/2&&abs(u*dz-v*dx)<(b.w+w)/2+.22
     }
     const stop=near(c.x,c.z,c.y,1.9,4.2)||cars.some(o=>o!==b&&o.o.visible&&near(o.x,o.z,o.y,o.w,o.d))||gateHit(b.x+dx*L,b.z+dz*L)
     b.stuck=stop?b.stuck+dt:0
     if(b.stuck>14&&hypot(b.x-c.x,b.z-c.z)>35){b.o.visible=false;continue}
     const limit=b.type==='cycle'?3.3:b.e.way.kind==='trunk'?15:b.e.way.w<6?5:8
     b.v=damp(b.v,stop?0:min(limit,(b.e.way.limit||70)/3.6),stop?4.8:.8,dt)
     b.t+=dt*b.v
     while(b.t>=b.e.l){
      b.t-=b.e.l
      const end=b.dir===1?b.e.b:b.e.a
      const opts=(graph.get(end[3])||[]).filter(v=>v.e!==b.e&&v.e.way.w>=(b.large?6:3.6))
      const heading=v=>v.e.angle+(v.dir===1?0:PI)
      opts.sort((a,d)=>abs(diff(heading(a),b.a))-abs(diff(heading(d),b.a)))
      if(!opts.length){b.o.visible=false;break}
      const next=opts[0];b.dir=next.dir;b.e=next.e
     }
     if(!b.o.visible)continue
     const [x,z,y]=point(b.e,b.dir,b.t,b.w)
     Object.assign(b,{x,z,y});b.a+=diff(b.e.angle+(b.dir===1?0:PI),b.a)*(1-Math.exp(-7*dt))
     b.o.position.set(x,y+.09,z);b.o.rotation.y=-b.a
    }
    for(const {o,r,legs}of peds){
     const f=(1+sin(clock*.065+r.id))*.5*(r.p.length-1),j=min(Math.floor(f),r.p.length-2),a=r.p[j],b=r.p[j+1]
     o.position.set(mix(a[0],b[0],f-j),mix(a[2],b[2],f-j),mix(a[1],b[1],f-j));o.visible=hypot(c.x-o.position.x,c.z-o.position.z)<150
     o.rotation.y=-Math.atan2(b[0]-a[0],a[1]-b[1]);legs[0].rotation.x=sin(clock*7)*.37;legs[1].rotation.x=-legs[0].rotation.x
    }
    submit()
   }}
  return api
 }
 Drive.traffic=traffic
})()
