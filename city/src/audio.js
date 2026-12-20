Drive.audio=()=>{
 let ctx,engine,low,horn,rail,wind,master
 function start(){
  if(ctx){ctx.resume();return}
  ctx=new AudioContext();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
  function tone(type,f){
   const o=ctx.createOscillator(),v=ctx.createGain()
   v.gain.value=0;o.type=type;o.frequency.value=f;o.connect(v);v.connect(master);o.start();return {o,v:v.gain}
  }
  engine=tone('triangle',55);low=tone('sine',29);horn=tone('sawtooth',368);rail=tone('triangle',204)
  const src=ctx.createBufferSource(),b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=b.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const filter=ctx.createBiquadFilter();filter.frequency.value=860;wind=ctx.createGain();wind.gain.value=0
  src.buffer=b;src.loop=true;src.connect(filter);filter.connect(wind);wind.connect(master);src.start()
 }
 function update(car,enabled,h,d,rain){
  if(!ctx)return
  const t=ctx.currentTime
  master.gain.setTargetAtTime(enabled?.58:0,t,.04)
  if(!enabled)return
  engine.o.frequency.setTargetAtTime(car.rpm/24,t,.08);engine.v.setTargetAtTime(.06+Math.abs(car.drive)*.075,t,.05)
  low.o.frequency.setTargetAtTime(car.rpm/40,t,.08);low.v.value=.09
  horn.v.setTargetAtTime(h?.16:0,t,.025);rail.v.setTargetAtTime(.12*Math.max(0,1-d/180),t,.1)
  wind.gain.setTargetAtTime((rain?.14:0)+Math.abs(car.v)*.004,t,.15)
 }
 return {start,update}
}
