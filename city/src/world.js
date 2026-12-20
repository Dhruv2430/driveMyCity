;(()=>{
 const T=THREE,{db,mats,terrain,streets,ground,segments,rail,clamp,buildingMesh,platform}=Drive
 const {floor,min,max,hypot,sin,cos,PI}=Math
 function world(canvas,settings){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.08,900)
  const light=new T.DirectionalLight(0xffebcc,2.1),fill=new T.HemisphereLight(0xfffaff,0xe8cfa9,1.75)
  light.castShadow=true
  Object.assign(light.shadow.camera,{left:-52,right:52,top:52,bottom:-52,near:1,far:215})
  light.shadow.normalBias=.045;light.shadow.bias=-.00025
  renderer.shadowMap.type=T.PCFSoftShadowMap
  scene.add(light,light.target,fill)
  const sky=new T.Mesh(new T.SphereGeometry(720,32,24),new T.ShaderMaterial({
   side:T.BackSide,uniforms:{topColor:{value:new T.Color()},bottomColor:{value:new T.Color()},sunDir:{value:new T.Vector3()}},
   vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 v;uniform vec3 topColor;uniform vec3 bottomColor;uniform vec3 sunDir;void main(){vec3 n=normalize(v);float r=distance(n,sunDir);vec3 col=mix(bottomColor,topColor,smoothstep(-0.06,.64,n.y));gl_FragColor=vec4(col+vec3(1.,.8,.5)*(1.-smoothstep(.024,.028,r)+.42*exp(-7.*r)),1.);\n#include <colorspace_fragment>\n}'
  }));scene.add(sky)
  scene.fog=new T.Fog(0xe6e4dd,190,470)
  let range=400,detailRange=200
  function resize(){
   const q=settings.quality
   range=[255,365,490,625][q];detailRange=[135,205,245,325][q]
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
   renderer.setPixelRatio(min(devicePixelRatio,[.8,1,1.35,1.7][q]));renderer.setSize(innerWidth,innerHeight)
   renderer.shadowMap.enabled=q>0
   const n=q>1?2048:1024
   if(light.shadow.mapSize.x!==n){light.shadow.map?.dispose();light.shadow.map=null;light.shadow.mapSize.set(n,n)}
  }
  resize()
  const size=128,tiles=new Map(),loaded=new Map()
  function cell(i,j){
   const key=i*10000+j
   if(!tiles.has(key))tiles.set(key,{i,j,key,roads:[],tracks:[],blocks:[],cuts:[]})
   return tiles.get(key)
  }
  for(const e of segments.concat(rail)){
   const i=floor((e.a[0]+e.b[0])/2/size),j=floor((e.a[1]+e.b[1])/2/size)
   const r=e.way.kind&&e.way.kind!=='rail'
   cell(i,j)[r?'roads':'tracks'].push(e)
   if(r&&min(e.a[2]-ground(...e.a),e.b[2]-ground(...e.b))<0)
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)cell(i+a,j+b).cuts.push(e)
  }
  for(const b of db.blocks)if(!b.hidden)cell(floor(b.p[0][0]/size),floor(b.p[0][1]/size)).blocks.push(b)
  function build(tile,detail){
   const group=new T.Group(),batch=new Drive.Batch(),pavement=new Drive.Faces(),solid=new Drive.Faces()
   const {i,j,roads,tracks,blocks,cuts}=tile,ctx={batch,pavement,solid,detail,tracks}
   terrain(group,(i+.5)*size,(j+.5)*size,size,cuts)
   for(const e of roads)streets(e,ctx)
   for(const e of tracks)streets(e,ctx)
   for(const b of blocks)buildingMesh(b,ctx)
   batch.flush(group);pavement.flush(group,mats.street);solid.flush(group)
   scene.add(group);loaded.set(tile.key,{group,detail,tile})
  }
  function drop(key){
   const {group}=loaded.get(key);scene.remove(group)
   for(const m of group.children)if(m.isInstancedMesh)m.dispose();else m.geometry.dispose()
   loaded.delete(key)
  }
  const fixed=new T.Group(),batch=new Drive.Batch(),solid=new Drive.Faces(),liquid=new Drive.Faces()
  for(const p of db.water)liquid.polygon(p,ground(...p[0])-.04,0xffffff)
  for(const {p,w}of db.streams)for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],l=Drive.dist(a,b)||1,dx=(b[1]-a[1])/l*w/2,dz=(a[0]-b[0])/l*w/2
   const side=(p,s)=>[p[0]+s*dx,ground(...p)-.063,p[1]+s*dz]
   liquid.quad(side(a,1),side(b,1),side(b,-1),side(a,-1),0xffffff)
  }
  for(const b of db.parks)solid.polygon(b.p,ground(...b.p[0])-.082,0x779757)
  for(const b of db.platforms)platform(b.p,{batch,solid})
  liquid.flush(fixed,mats.water);solid.flush(fixed);batch.flush(fixed);scene.add(fixed)
  let queue=[],last=[1e6,0],oldRange=0
  function stream(x,z,first=false){
   if(hypot(last[0]-x,last[1]-z)>24||range!==oldRange||first){
    last=[x,z];oldRange=range;queue=[]
    const distance=t=>hypot(x-(t.i+.5)*size,z-(t.j+.5)*size)
    for(const [k,item]of loaded)if(distance(item.tile)>range+205)drop(k)
    const r=Math.ceil(range/size)+1
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
     const tile=cell(floor(x/size)+i,floor(z/size)+j),d=distance(tile),detail=d<detailRange+58
     if(d<range+120&&loaded.get(tile.key)?.detail!==detail)queue.push({d,detail,tile})
    }
    queue.sort((a,b)=>b.d-a.d)
   }
   const end=performance.now()+3
   while(queue.length&&(queue.at(-1).d<155||performance.now()<end)){
    const {tile,detail}=queue.pop()
    if(loaded.has(tile.key))drop(tile.key)
    build(tile,detail)
   }
  }
  const rainGeo=new T.BufferGeometry(),rainPos=[]
  for(let i=0;i<1100;i++){
   const x=sin(i*35)*26,y=(i*17.6)%32-12,z=cos(i*12.1)*26
   rainPos.push(x,y,z,x+.06,y-.57,z)
  }
  rainGeo.setAttribute('position',new T.Float32BufferAttribute(rainPos,3))
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xe1efff,transparent:true,opacity:.48}));scene.add(rain)
  const night=new T.Color(0x132439),dusk=new T.Color(0xffad74),blue=new T.Color(0x579ed7),overcast=new T.Color(0x808b98)
  function render(c,t){
   stream(c.x,c.z)
   const phase=(settings.time-6)*PI/12,h=sin(phase),day=clamp(h*3+.22,0,1),cloud=settings.weather!=='Clear'
   const u=sky.material.uniforms
   u.topColor.value.copy(night).lerp(cloud?overcast:blue,day)
   u.bottomColor.value.set(0x25324b).lerp(dusk,clamp(day*2,0,1)).lerp(new T.Color(cloud?0xc4ced1:0xffeed2),day**2)
   u.sunDir.value.set(cos(phase),h,-.4).normalize()
   sky.position.copy(camera.position)
   scene.fog.color.copy(u.bottomColor.value);scene.fog.near=range*.64;scene.fog.far=range
   light.position.copy(u.sunDir.value).multiplyScalar(90).add(new T.Vector3(c.x,c.y,c.z))
   light.target.position.set(c.x,c.y,c.z)
   light.intensity=day*(cloud?.65:2.28);fill.intensity=.42+day*1.32
   mats.glow.color.set(day<.5?0xffdc88:0xd5dcda)
   rain.visible=settings.weather==='Rain';rain.position.set(c.x,c.y+8-(t*14)%8,c.z)
   mats.street.roughness=rain.visible?.23:.92;mats.street.color.setScalar(rain.visible?.64:1)
   renderer.render(scene,camera)
  }
  return {scene,camera,resize,render,stream,renderer}
 }
 Drive.world=world
})()
