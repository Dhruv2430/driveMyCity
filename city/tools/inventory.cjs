// Export exceptions and structures as inspectable CSV alongside the report.
const fs=require('node:fs')
process.chdir(__dirname+'/..')
require('../data/city.js')
require('../src/geo.js')
const rows=[['osm_way','type','class','layer','lat_start','lon_start','lat_end','lon_end','length_m','model_start_offset_m','status']]
for(const r of [...CITY.roads,...CITY.rails,...CITY.walks])if(r.grade){
 const a=r.p[0],b=r.p.at(-1),length=r.p.slice(1).reduce((s,p,i)=>s+Drive.dist(p,r.p[i]),0)
 rows.push([r.id,r.grade>0?'bridge':'tunnel',r.kind||'pedestrian',r.layer??'unknown',...Drive.coords(...a).map(v=>v.toFixed(7)),...Drive.coords(...b).map(v=>v.toFixed(7)),length.toFixed(1),(a[2]-Drive.ground(...a)).toFixed(2),'OSM way / dimensions estimated'])
}
fs.writeFileSync('data/crossings.csv',rows.map(r=>r.join(',')).join('\n')+'\n')
fs.writeFileSync('data/footprint-review.csv','osm_way,reason\n'+Drive.omitted.map(id=>id+',estimated road envelope').join('\n')+'\n')
