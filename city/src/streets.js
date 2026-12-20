;(()=>{
 const {db,ground,project,around,building,water,clamp,mix,sign,plane,cube,cyl,ball,mats}=Drive
 const {abs,max,min,hypot,atan2,sin,cos}=Math
 function terrain(group,cx,cz,size,roads){
  const cuts=roads.filter(e=>e.a[2]<ground(...e.a)-.01||e.b[2]<ground(...e.b)-.01)
  const n=cuts.length?size:db.dem?16:1
  const g=new THREE.PlaneGeometry(size,size,n,n);g.rotateX(-Math.PI/2)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=cx+pos.getX(i),z=cz+pos.getZ(i),base=ground(x,z)
   let y=base-.13
   if(cuts.length)for(const e of around(x,z)){
    const p=project(e,x,z)
    if(p.d<e.half+2.1)y=min(y,p.y-.28+max(0,p.d-e.half-.85)*5)
   }
   pos.setY(i,y);g.attributes.uv.setXY(i,x/14,z/14)
  }
  g.computeVertexNormals()
  const mesh=new THREE.Mesh(g,mats.ground);mesh.position.set(cx,0,cz);mesh.receiveShadow=true;group.add(mesh)
 }
 function streets(e,ctx){
  const {way:r,a,b,dx,dz,l,s,half:h,angle}=e,{pavement,solid,batch,detail}=ctx
  const rail=r.kind==='rail',walk=!r.kind
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,y=(a[2]+b[2])/2
  const grade=y-ground(x,z),slope=atan2(b[2]-a[2],l),span=hypot(l,b[2]-a[2])
  const at=(u,t,v)=>[a[0]+dx*t+dz*u,a[2]+(b[2]-a[2])*t/l+v,a[1]+dz*t-dx*u]
  function stripe(u,w,v,k,start=0,end=l,face=pavement){
   face.quad(at(u-w/2,start,v),at(u-w/2,end,v),at(u+w/2,end,v),at(u+w/2,start,v),k)
  }
  function part(u,v,w,H,d,k,mat=mats.props){batch.put(x+dz*u,y+v,z-dx*u,w,H,d,k,-angle,cube,mat,slope)}
  function every(interval,fn){
   const n=Math.ceil(s/interval)*interval
   for(let t=n;t<s+l-.00001;t+=interval)fn(t-s,Math.round(t/interval))
  }
  if(rail){
   stripe(0,2.95,-.045,0x8e8175,-.04,l+.04)
   for(const u of [-.79,.79])part(u,.062,.107,.115,span+.035,0x4b4240)
   if(detail)every(.91,t=>batch.put(...at(0,t,.008),2.44,.085,.21,0x67544b,-angle))
   if(grade>.35)part(0,-.38,3,.73,span+.04,0x918778)
   if(detail&&r.name)every(47,t=>{
    const q=at(3,t,0)
    if(around(q[0],q[2]).some(o=>project(o,q[0],q[2]).d<o.half+.3))return
    batch.put(q[0],q[1]+3.6,q[2],.15,7.2,.15,0x4c5956,-angle)
    batch.put(...at(1.5,t,6.1),3.3,.12,.12,0x454944,-angle)
   })
   if(r.name)part(0,5.96,.03,.03,span+.06,0x45372d)
   return
  }
  if(walk){part(0,-.12,2,.26,span+.1,0xd1bba1);if(r.grade)for(const u of [-1,1])part(u,.5,.1,1,span,0x355768);return}
  const major=r.w>=6||r.dir
  const color=r.restricted?0x998875:major?0x51555b:0x67686a
  stripe(0,r.w+.9,-.054,0xb4a793,-.32,l+.32)
  stripe(0,r.w,.018,color,-.16,l+.16)
  // Close outer bends with a bevel, avoiding gaps in tight corners.
  if(e.prev){
   const v=e.prev
   for(const sign of [-1,1]){
    const u=h*sign
    pavement.tri([a[0],a[2]+.018,a[1]],[a[0]+u*v.dz,a[2]+.018,a[1]-u*v.dx],at(u,0,.018),color)
   }
  }
  if(major&&!e.open){
   for(const side of [-1,1])stripe(side*(h-.21),.105,.042,0xfff7e2)
   if(!r.dir||r.w>6.5)every(6,t=>stripe(0,.135,.046,0xfff5cf,t,min(l,t+2.8)))
  }
  if(abs(grade)>.13||r.grade){
   if(grade>0){
    part(0,-.32,r.w+.62,.62,span+.11,0xb3aba0)
    if(e.pier){
     const {x:X,y:Y,z:Z}=e.pier


     batch.put(X,Y-grade/2-.22,Z,1.65,grade,1.3,0xbfb8a6,-angle)
     batch.put(X,Y-.95,Z,r.w-.8,.86,1.7,0x9b998e,-angle)
    }
   }else{
    if(r.grade<0)part(0,-grade-.33,r.w+1.65,.55,span+.12,0x918b7f)
    if(!e.open)for(const side of [-1,1]){
     const H=abs(grade)+.46
     batch.put(x+dz*side*(h+.32),y+H/2-.15,z-dx*side*(h+.32),.62,H+.28,l+.16,0xb0ab9b,-angle)
    }
    if(r.grade<0)every(6,t=>batch.put(...at(0,t,4.84),2,.08,.28,0xffefa4,-angle,cube,mats.glow))
   }
   if(!e.open)for(const side of [-1,1]){
    part(side*(h+.05),.23,.32,.5,span+.06,0xd4cbb7)
    part(side*(h+.05),1,.12,.11,span+.12,0x374d55)
    every(2,(t,i)=>{
     batch.put(...at(side*(h+.05),.0+t,.68),.085,.72,.085,0x3b4747,-angle)
     batch.put(...at(side*(h-.13),t,.24),.04,.41,1,i%2?0xf4aa27:0x262e35,-angle,cube,mats.props,slope)
    })
   }
  }
  if(major&&grade>-.3&&!e.open){
   every(30,(t,i)=>{
    const side=i%2?1:-1,u=side*(h+.5),[X,Y,Z]=at(u,t,0)
    if(around(X,Z).some(o=>o.way!==r&&project(o,X,Z).d<o.half+.35))return
    batch.put(X,Y+3.6,Z,.069,7.3,.069,0x445459,0,cyl)
    batch.put(...at(u-side*.9,t,7.16),2,.087,.11,0x445459,-angle)
    batch.put(...at(u-side*1.68,t,7.1),.83,.115,.34,0xfffcdf,-angle,cube,mats.glow)
   })
  }
  if([216933076,632538368,635226370].includes(r.id)&&s<=.001){
   const word=r.id===216933076?'ઝાલોદ  •  JHALOD':r.id===632538368?'અંડરબ્રિજ  •  UNDERPASS':'NH 56'
   const base=r.grade<0?3.45:3.15
   const offset=r.grade<0?0:h+2.15
   const [X,Y,Z]=at(offset,0,base)
   if(r.grade>0)batch.put(X,Y-base/2,Z,.085,base,.085,0x404647,0,cyl)
   for(const k of [1,-1])batch.put(X+dx*.12*k,Y,Z+dz*.12*k,3.85,.9,1,0xffffff,-angle+(k>0?Math.PI:0),plane,sign(word))
  }
  if(major&&abs(grade)<.12&&!r.grade){
   every(12,(t,i)=>{
    const side=(i+r.id)%2?1:-1,u=side*(h+2.4+abs(sin(x))*2)
    const [X,Y,Z]=at(u,t,0)
    if(around(X,Z).some(o=>project(o,X,Z).d<o.half+1.6)||building(X,Z,Y+.5)||water(X,Z)||ctx.tracks.some(o=>project(o,X,Z).d<4))return
    const H=3.5+1.7*sin(X*23)
    batch.put(X,Y+H*.49,Z,.145,H+.42,.145,0x604c33,0,cyl)
    for(let k=0;k<(detail?4:1);k++)batch.put(X+cos(k*2)*1.1,Y+H+.42+(k===3?1.2:0),Z+sin(k*2),1.75,1.9,1.68,[0x55733c,0x73913c,0x416843,0x809744][k],X+k,ball,mats.leaf)
   })
  }
 }
 Object.assign(Drive,{terrain,streets})
})()
