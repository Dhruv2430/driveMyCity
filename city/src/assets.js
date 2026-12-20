;(()=>{
 const T=THREE,pi=Math.PI,cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,12),plane=new T.PlaneGeometry(),ball=new T.DodecahedronGeometry(1,0),white=0xfffaf2
 function texture(w,h,draw){
  const el=document.createElement('canvas');el.width=w;el.height=h
  draw(el.getContext('2d'),w,h)
  const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function noise(base){
  const t=texture(256,256,(g,w,h)=>{
   let s=127
   const random=()=>((s=Math.imul(s,16807)>>>0)/4294967296)
   g.fillStyle=base;g.fillRect(0,0,w,h)
   for(let j=0;j<34000;j++){
    g.fillStyle=j%2?'#fff2':'#0002';g.fillRect(random()*w,random()*h,j%6?1:2,1)
   }
   for(let j=0;j<60;j++){g.fillStyle='#33241109';g.fillRect(random()*w,random()*h,random()*39,random()*17)}
  })
  t.wrapS=t.wrapT=T.RepeatWrapping;return t
 }
 const mats={
  ground:new T.MeshStandardMaterial({map:noise('#b5ad83'),roughness:1}),
  street:new T.MeshStandardMaterial({map:noise('#eeeeee'),vertexColors:true,roughness:.89,side:T.DoubleSide}),
  water:new T.MeshStandardMaterial({color:0x398796,metalness:.18,roughness:.2,side:T.DoubleSide}),
  solid:new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),
  props:new T.MeshLambertMaterial(),leaf:new T.MeshLambertMaterial({flatShading:true}),
  glow:new T.MeshBasicMaterial({color:0xfff1bc}),
  signs:new Map()
 }
 function sign(text,color='#14605b'){
  if(mats.signs.has(text))return mats.signs.get(text)
  const map=texture(512,126,(g,w,h)=>{
   g.fillStyle=color;g.fillRect(0,0,w,h);g.strokeStyle='#fff5db';g.lineWidth=5;g.strokeRect(6,6,w-12,h-12)
   g.fillStyle='#fffcef';g.textAlign='center';g.textBaseline='middle';g.font='bold 54px system-ui';g.fillText(text,256,62,475)
  })
  const m=new T.MeshBasicMaterial({map,side:T.DoubleSide});mats.signs.set(text,m);return m
 }
 // Instance data lives only as long as the surrounding cell.
 class Batch{
  groups=new Map()
  obj=new T.Object3D()
  put(x,y,z,w,h,d,color,yaw=0,geo=cube,mat=mats.props,pitch=0,roll=0){
   if(!this.groups.has(mat))this.groups.set(mat,new Map())
   const byGeo=this.groups.get(mat)
   if(!byGeo.has(geo))byGeo.set(geo,[])
   const o=this.obj;o.position.set(x,y,z);o.rotation.set(pitch,yaw,roll,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
   byGeo.get(geo).push([o.matrix.clone(),color])
  }
  flush(group){
   const c=new T.Color()
   for(const [m,items]of this.groups)for(const [g,rows]of items){
    const mesh=new T.InstancedMesh(g,m,rows.length)
    rows.forEach(([mat,k],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,c.set(k))})
    mesh.castShadow=mesh.receiveShadow=!m.isMeshBasicMaterial
    group.add(mesh)
   }
  }
 }
 class Faces{
  pos=[];colors=[];uv=[]
  tri(a,b,c,k){
   const col=new T.Color(k)
   for(const p of [a,b,c]){this.pos.push(...p);this.colors.push(col.r,col.g,col.b);this.uv.push(p[0]/6,p[2]/6)}
  }
  quad(a,b,c,d,k){this.tri(a,b,c,k);this.tri(a,c,d,k)}
  polygon(p,y,k){
   for(const tri of T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[])){
    const [a,b,c]=tri.map(i=>[p[i][0],y,p[i][1]])
    this.tri(a,c,b,k)
   }
  }
  flush(group,mat=mats.solid){
   if(!this.pos.length)return
   const g=new T.BufferGeometry()
   for(const [name,data,n] of [['position',this.pos,3],['color',this.colors,3],['uv',this.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,n))
   g.computeVertexNormals()
   const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;mesh.castShadow=mat===mats.solid;group.add(mesh)
  }
 }
 function player(scene){
let car=new T.Group();scene.add(car);
const red=0xf44421,black=0x151e29,glass=0x223748;
function piece(x,y,z,w,h,d,k,g=cube,parent=car){let o=new T.Mesh(g,new T.MeshPhongMaterial({color:k,shininess:55}));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;parent.add(o);return o}
function shell(rows,k){
 let arr=[];for(let [y,w,l,r] of rows)for(let [x,z] of [[-w+.14,l],[w-.14,l],[w,l+.17],[w,r-.17],[w-.14,r],[-w+.14,r],[-w,r-.17],[-w,l+.17]])arr.push(x,y,z);
 let g=new T.BufferGeometry(),ix=[];g.setAttribute('position',new T.Float32BufferAttribute(arr,3));for(let i=8;i<arr.length/3;i++){let j=i%8===7?i-7:i+1;ix.push(i-8,i,j,j,j-8,i-8)}
 let n=arr.length/3-8;for(let i=1;i<7;i++)ix.push(n,n+i+1,n+i);
 g.setIndex(ix);g.computeVertexNormals();let o=piece(0,0,0,1,1,1,k,g);o.material.side=T.DoubleSide}
shell([[.19,.91,-2.05,2.1],[.53,1,-2.17,2.14],[.89,.97,-2.05,2.08],[1,.87,-1.35,1.86]],red);
shell([[.96,.87,-1.38,1.63],[1.49,.72,-.53,.86]],glass);
shell([[1.48,.74,-.56,.9],[1.54,.69,-.47,.82]],red);
piece(0,.68,2.12,1.73,.26,.07,black);piece(0,.3,2.125,1.72,.21,.07,black);piece(0,.47,2.17,.59,.16,.03,white);
let plate=document.createElement('canvas');plate.width=320;plate.height=80;let pen=plate.getContext('2d');pen.fillStyle='#fff';pen.fillRect(0,0,320,80);pen.fillStyle='#101827';pen.font='bold 45px Arial';pen.fillText('GJ 20 DD 0024',5,59,310);piece(0,.47,2.19,.6,.15,1,white,plane).material=new T.MeshBasicMaterial({map:new T.CanvasTexture(plate)});
let lamps=[],wheels=[],backup=[],front=[];
for(let s of [-1,1]){
 for(let z of [-1.36,1.35]){
 const pivot=new T.Group(),rim=new T.Group()
 pivot.position.set(.94*s,.39,z);pivot.add(rim);car.add(pivot)
 piece(0,0,0,.395,.24,.395,0x121418,cyl,rim).rotation.z=pi/2
 piece(s*.13,0,0,.26,.035,.26,0x687783,cyl,rim).rotation.z=pi/2
 for(let i=0;i<4;i++)piece(s*.15,0,0,.02,.47,.04,0xcad2d3,cube,rim).rotation.x=i*pi/4
 wheels.push({pivot,rim,z})
 }
 backup.push(piece(.29*s,.69,2.195,.115,.09,.025,0xe0e0da))
  piece(.86*s,1.19,-.55,.09,.48,.11,black).rotation.x=.92;
 piece(.795*s,1.23,.23,.065,.56,.1,black);
 piece(1.03*s,1.08,-.74,.29,.14,.24,red);
 front.push(piece(.63*s,.71,-2.075,.46,.14,.08,white));
 lamps.push(piece(.56*s,.71,2.17,.53,.095,.035,0xff1023));
 piece(.67*s,.27,2.175,.19,.09,.04,0x83909a);piece(.64*s,1,1.89,.055,.21,.14,black)
}
piece(0,1.105,1.91,1.9,.055,.33,black);piece(0,.7,2.17,.1,.06,.03,white);
for(let s of [-1,1]){
 piece(.54*s,.695,2.195,.48,.018,.01,0xffc287);
 piece(.61*s,.29,2.196,.25,.07,.03,0x12191d);
 piece(.8*s,.89,2.065,.16,.036,.03,red);
 piece(.86*s,.47,2.084,.14,.04,.025,0xff3b21);
}
piece(0,.345,2.17,.85,.038,.05,0x44515a);
piece(0,.936,1.91,1.49,.028,.07,0x171e24);
 const beam=new T.SpotLight(0xfff4cf,0,56,.51,.56,1.25)
 beam.position.set(0,.85,-2.2);beam.target.position.set(0,0,-17);car.add(beam,beam.target)
 const shadow=new T.Mesh(new T.PlaneGeometry(3,5.6),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(128,128,g=>{
  const gradient=g.createRadialGradient(64,64,8,64,64,63)
  gradient.addColorStop(0,'#090d1ad9');gradient.addColorStop(1,'#090d1a00');g.fillStyle=gradient;g.fillRect(0,0,128,128)
 })}))
 shadow.rotation.x=-pi/2;shadow.position.y=.03;car.add(shadow)
 return (c,dt,visible)=>{
  car.position.set(c.x,c.y+.065+c.bounce,c.z);car.rotation.set(c.pitch,-c.a,c.roll,'YXZ')
  for(const part of car.children)if(part!==beam&&part!==beam.target)part.visible=visible
  for(const w of wheels){w.rim.rotation.x-=c.v*dt/.395;w.pivot.rotation.y=w.z<0?-(c.wheel||0):0}
  for(const p of lamps)p.material.emissive.set(c.brake?0xff2414:0x660508)
  for(const p of backup)p.material.emissive.set(c.gear<0?0xffffff:0x121414)
  for(const p of front)p.material.emissive.set(c.lights?0xffffbf:0)
  beam.intensity=c.lights?340:0
 }
 }
 Object.assign(Drive,{cube,cyl,ball,plane,mats,sign,texture,Batch,Faces,player})
})()
