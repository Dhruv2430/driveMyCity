;(()=>{
 const {db,plane,ground,cyl,mats,sign,dist,inside,around,project}=Drive
 const colors=[0xe2be91,0xd2e2c1,0xf0d8b0,0x8cbab5,0xd78669,0xf6ce9b,0xaabfcd,0xe4ded3]
 function buildingMesh(b,{solid,batch,detail}){
  const {id,p,h,base}=b,roof=h+base,k=colors[id%colors.length]
  const grey=0x47535b,white=0xf4e7cd
  solid.polygon(p,roof,white)
  const mid=[0,1].map(i=>p.reduce((a,v)=>a+v[i],0)/p.length)
  if(detail&&inside(...mid,p)&&id%3){
   batch.put(mid[0],roof+.77,mid[1],.81,1.5,.81,0x262e35,0,cyl)
   batch.put(mid[0],roof+1.56,mid[1],.49,.12,.49,0x1d2326,0,cyl)
  }
  for(let i=0;i<p.length;i++){
   const a=p[i],c=p[(i+1)%p.length],l=dist(a,c)
   if(!l)continue
   const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2,dx=(c[0]-a[0])/l,dz=(c[1]-a[1])/l
   const side=inside(x-dz*.08,z+dx*.08,p)?-1:1
   const yaw=Math.atan2(-dz*side,dx*side)
   const part=(u,v,w,W,H,D,color,geo,mat)=>batch.put(x+side*(dx*u-dz*w),base+v,z+side*(dz*u+dx*w),W,H,D,color,yaw,geo,mat)
   part(0,h/2-.17,-.08,l,h+.34,.17,k)
   part(0,h+.14,0,l+.07,.28,.22,white)
   if(!detail||l<2)continue
   const street=around(x,z).some(e=>project(e,x,z).d<e.half+10)
   const floors=Math.max(1,Math.round(h/3.25)),n=Math.max(1,Math.min(16,Math.floor(l/2.9)))
   for(let j=0;j<floors;j++){
    const y=j*h/floors,shop=street&&j===0&&id%4===1&&l>4
    if(shop){
     part(0,1.17,.05,l-.45,2.34,.1,0x63787d)
     for(let L=.28;L<2.26;L+=.24)part(0,L,.13,l-.45,.045,.04,grey)
     part(0,2.48,.32,l,.13,.73,id%2?0xcf6337:0x278774)
     part(0,2.94,.14,Math.min(7,l-.12),.8,1,0xffffff,plane,sign(['દાહોદ','દુકાન  •  SHOP','સ્વાગત'][id%3],'#844431'))
     continue
    }
    for(let m=0;m<n;m++){
     const u=l*((m+.5)/n-.5),door=!j&&m===0
     part(u,y+(door?1.1:1.69),.07,1.23,door?2.25:1.4,.13,door?0x65503f:0x294754,undefined,!door&&id%4===0?mats.glow:undefined)
     part(u,y+2.49,.18,1.52,.12,.53,white)
     if(!door)part(u,y+1.71,.17,.075,1.49,.08,white)
    }
    if(street&&j&&id%2){
     part(0,y,.33,l,.18,.73,white);part(0,y+.81,.61,l,.08,.07,grey)
     for(let u=-l/2;u<l/2;u+=.65)part(u,y+.44,.61,.045,.74,.06,grey)
    }
   }
  }
 }
 function platform(p,{batch,solid}){
  const y=ground(...p[0])+.89
  solid.polygon(p,y,0xe3cab1)
  let longest=0,edge
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length],l=dist(a,b)
   solid.quad([a[0],y,a[1]],[b[0],y,b[1]],[b[0],y-1.1,b[1]],[a[0],y-1.1,a[1]],0x866958)
   if(l>longest){longest=l;edge=[a,b]}
  }
  const [a,b]=edge,dx=(b[0]-a[0])/longest,dz=(b[1]-a[1])/longest
  const side=inside((a[0]+b[0])/2-dz,(a[1]+b[1])/2+dx,p)?1:-1,yaw=Math.atan2(-dz,dx)
  for(let i=5;i<longest-4;i+=10){
   const x=a[0]+dx*i-dz*side*3,z=a[1]+dz*i+dx*side*3
   if(!inside(x,z,p))continue
   batch.put(x,y+2.3,z,.25,4.6,.25,0x46788a,yaw)
   batch.put(x,y+4.65,z,10.05,.24,5.4,0x427e9b,yaw)
   batch.put(x,y+4.46,z,10,.12,5.56,0xf4d090,yaw)
   if(i%50===5)for(const s of [1,-1])batch.put(x-dz*s*.21,y+3,z+dx*s*.21,4.8,1.15,1,0xffffff,yaw+(s<0?Math.PI:0),plane,sign('દાહોદ   DAHOD','#ae6414'))
  }
 }
 Object.assign(Drive,{buildingMesh,platform})
})()
