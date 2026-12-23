// Deterministic renderer checks. Uses the production scene and posed cameras, with HUD hidden.
const { resolve } = require('node:path');
const { mkdirSync } = require('node:fs');
const out = resolve(process.env.HC_SHOTS || '_local/hydratation-city/shots');
mkdirSync(out, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  try {
    let p = await b.newPage({ viewport: { width: +process.env.W || 1120, height: +process.env.H || 680 } });
    // Skip the questions of the first visit.
    await p.addInitScript(() => localStorage.setItem('vc.hydratationCity.prefs.v1', localStorage['vc.hydratationCity.prefs.v1'] || '{}'));
    const errors = [];
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    p.on('pageerror', (e) => errors.push(e.stack));
    await p.route('**/app.js', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: `
import {createView} from './view.js'
import {report} from './police.js'
import {paths,height,outer,inner,point,nearby,regional,home,accesses,yards,bars} from './world.js'
import {world,join,step,vehicle,command} from './core.js'
const settings={quality:'ultra',wet:true,sky:true,animation:true,shadows:true,wind:true,reflections:true}
document.querySelectorAll("main>*:not(#city)").forEach(el=>el.hidden=true);let draw=createView(document.getElementById('city'),settings)
window.show=(name)=>{
 settings.quality=['low','wetLow','junctionLow','gardenLow','lawnLow'].includes(name)?'low':'ultra';settings.shadows=settings.reflections=settings.quality!=='low'
 let w=world(),p=join(w,'local','Sol');step(w,{})
 document.documentElement.lang=${JSON.stringify(process.env.HC_LANG||'en')}
 if (name.startsWith('maverick')) {
   const c = vehicle('classic-maverick', 'maverick', -422, 197.4, 0)
   const cabin = name === 'maverickCab'
   c.paint = name === 'maverickBlue' ? 'mistBlue' : 'white'
   w.cars = [c]
   w.hour = name === 'maverickRear' ? 15 : 10
   const [x,z,y,a,pitch] = {
     maverick: [2.93, 2.43, 1.09, -2.225, 0.362],
     maverickBlue: [3.32, 1.89, 1.37, -2.418, 0.285],
     maverickRear: [-3.66, -1.44, 1.33, 0.557, 0.301],
     maverickCab: [0, 0, 0, 0, -0.33],
   }[name]
   if (cabin) c.driver = p.id
   else p.drone = {x:c.x+x,z:c.z+z,y:c.y+y,a}
   for(let i=0;i<4;i++)draw(w,p,{first:true,yaw:cabin ? 0.37 : 0,pitch,fps:60},10+i*.017,.017)
   return
 }
 if(['hilux','hiluxRear','hiluxCab'].includes(name)){
   const c=vehicle('park1','hilux',-422,197.4,0)
   const rear=name==='hiluxRear'
   w.cars=[c]
   w.hour=rear?15.6:10
   if(name==='hiluxCab')c.driver=p.id
   else p.drone={x:c.x+(rear?-3.28:3.31),z:c.z+3.1,y:c.y+(rear?2.2:1.56),a:rear?-.76:-2.39}
   for(let i=0;i<4;i++)draw(w,p,{first:true,yaw:0,pitch:name==='hiluxCab'?0:rear?.24:.37,fps:60},10+i*.017,.017)
   return
 }
 if (['ridgeFork','ridgeDrive','ridgeMerge'].includes(name)) {
   const path=paths.find(r=>r.id===(name==='ridgeMerge'?'NER1':'NE'))
   const q=point(path,path.len-(name==='ridgeDrive'?490:name==='ridgeMerge'?108:165))
   w.hour=14
   p.drone={...q,y:q.y+(name==='ridgeFork'?128:3)}
   for(let i=0;i<4;i++)draw(w,p,{first:true,yaw:0,pitch:name==='ridgeFork'?-.08:.40,fps:60},10+i*.017,.017)
   return
 }
 if (['cornerEntry','cornerExit','cornerAerial'].includes(name)) {
   const a=accesses.find(a=>a.side==='orchards')
   const e=a.ramps[1].merge
   const q=point(inner,e.join+60)
   w.hour=14
   p.drone=name==='cornerExit'?{x:q.x,z:q.z,y:q.y+2.5,a:q.a+Math.PI}
     :name==='cornerEntry'?{x:a.x+3,z:a.z,y:a.y+2.3,a:0}
     :{x:a.x+10,z:a.z+180,y:165,a:-Math.PI/2}
   for(let i=0;i<4;i++)draw(w,p,{first:true,yaw:0,pitch:name==='cornerAerial'?-.32:.43,fps:60},10+i*.017,.017)
   return
 }
 const roomViews = {
   facade:[0,21,-Math.PI/2,0.12], facadeNight:[0,21,-Math.PI/2,0.12],
   balcony:[-5.9,6.63,0.18,-0.12], balconyDoor:[-4,1.72,Math.PI/2,-0.12],
   doubleBed:[-3.32,4.68,-1.92,-0.15], bathroomDoor:[4.7,1.86,-1.44,-0.1],
   frontDoor:[4,12,-Math.PI/2,-0.1],entranceHall:[4,5.4,-2.54,-0.12],
   lounge:[-1.75,5.78,-2.55,-0.19], kitchen:[-1.76,-0.63,-2.32,-0.17],
   bathroom:[4.9,-2.8,-1.2,-0.2], stairs:[-5.64,-5.45,-0.09,0.23],
   landing:[5.3,-4.9,2.89,-0.21], bedroomOne:[-2.95,-1.74,1.85,-0.13], bedroomTwo:[3,-1.58,1.35,-0.17],
 };
 if (roomViews[name]){
    const [x,z,a,pitch]=roomViews[name], h=home(0), upstairs=['landing','bedroomOne','bedroomTwo','balcony','balconyDoor','doubleBed'].includes(name);
    Object.assign(p,{x:h.x+x,z:h.z+z,a,y:height(h.x,h.z)+(upstairs?3.72:z>7?0:0.16),floor:upstairs?'H1':z>7?'G':'H0'});
    w.hour=name==='facadeNight'?22:17;
    if(name==='balconyDoor'||name==='balcony') w.houseDoors[0]=48;
    for(let i=0;i<4;i++)draw(w,p,{first:true,yaw:0,pitch,fps:60},10+i*.017,i===0?.3:.017)
    return
 }
 if(['riverBend','riverWalk','riverFall','riverSplash','model3','model3Rear','model3Cab','model3Paint'].includes(name)){
   w.hour=14.7
   if(name==='riverBend')p.drone={x:-22,y:286,z:-145,a:1.54}
   if(name==='riverWalk')p.drone={x:-32,y:5,z:160,a:-1.63}
   if(name==='model3Paint')p.drone={x:-353.9,y:2.43,z:11.7,a:0.94}
   if(['model3','model3Rear','model3Cab'].includes(name)){
      const c=w.cars.find(c=>c.id==='model3-red')
      Object.assign(c,{x:-239,z:3,a:0,driver:p.id})
      w.cars=[c]
      if(name!=='model3Cab')p.drone={x:c.x+(name==='model3'?4.6:-4.6),z:6.6,y:1.5,a:name==='model3'?-2.47:-.67}
   }
   if(name==='riverFall'||name==='riverSplash'){
      const c=w.cars.find(c=>c.id==='model3-red')
      Object.assign(c,{x:4,z:4,v:20,a:Math.PI/2,driver:p.id})
      w.cars=[c]
      for(let i=0;i<(name==='riverFall'?30:44);i++)step(w,{local:{go:1}})
      if(!c.sinking)throw Error('Bridge rail failed to yield')
   }
   const tilt={riverBend:-.33,riverWalk:.34,model3Paint:.34,model3:.41,model3Rear:.41}
   for(let i=0;i<4;i++)draw(w,p,{first:true,yaw:0,pitch:tilt[name]??0,fps:60},10+i*.017,.017)
   return
 }
 if(['auraNight','auraDay','auraDrive'].includes(name)){
    w.hour=name==='auraDay'?12:22;
    if(name==='auraDrive'){
      Object.assign(p,{x:-319.2,z:32.3,y:0})
      if(command(w,p,'use')!=='ok')throw Error('Night theft failed')
    }else p.drone={x:-344,y:1.94,z:25.6,a:1.1}
    for(let i=0;i<4;i++)draw(w,p,{first:false,yaw:0,pitch:p.drone?.44:0,fps:60},10+i*.017,.017)
    return
 }
 const central={dealer:[-336,6,3.8],showroom:[-337,25,2.1],bars:[bars.x-3,8,2.3],armory:[-235,5,2],yard:[yards[0].x,yards[0].streetZ+1,3.1],compound:[yards[0].x,yards[0].streetZ+23,4.6],courier:[-236,-4,1.6],plate:[-246,2,1.5]}
 if(central[name]){
    const [x,z,y]=central[name]
    p.drone={x,z,y:height(x,z)+y,a:name==='courier'?-.72:name==='plate'?0:Math.PI/2}
    w.hour=name==='bars'?19:13
    let motion
    if(name==='plate'){
      const c=vehicle('demo','sport',-241,2)
      const other=join(w,'demo','Cristian')
      c.driver=other.id
      w.cars=[c]
      motion={pose:item=>item}
    }
    for(let i=0;i<4;i++)draw(w,p,{first:true,yaw:0,pitch:name==='compound'?.26:.5,fps:60,motion},10+i*.017,.017)
    return
 }
 if(['motoLift','motoBrake','motoTurn','motoCoast','motoFirst','motoRear','motoGap'].includes(name)){
   const c=vehicle('park1','moto',-256,3)
   Object.assign(c,{driver:p.id,v:14})
   w.cars=[c];w.people=[];w.hour=15
   const advance=(n,input)=>{for(let i=0;i<n;i++)step(w,{local:input})}
   const turn=name==='motoTurn'
   if(name==='motoGap'){
     for(let side of [-1,1])w.cars.push(vehicle('park'+(side+4),'car',-245,3+side*1.6))
     advance(25,{})
     if(!c.v)throw Error('Blocked in gap')
   }else if(turn)advance(12,{turn:1})
   else if(name==='motoBrake'){
     Object.assign(c,{v:42,fast:true})
     advance(36,{brake:1})
     if(c.wheelLift>=0)throw Error('Rear wheel stayed down')
   }else{
     Object.assign(c,{v:0,fast:true})
     advance(21,{go:1})
     if(c.wheelLift<=0)throw Error('Front wheel stayed down')
   }
   if(name==='motoCoast')advance(13,{})
   if(!['motoFirst','motoRear','motoGap'].includes(name)){
     const a=c.a+(turn?.12:1.32)
     p.drone={x:c.x-3.4*Math.cos(a),z:c.z-3.4*Math.sin(a),y:c.y+1.44,a}
   }
   for(let i=0;i<4;i++)draw(w,p,{first:name==='motoFirst',yaw:0,pitch:p.drone?.42:0,fps:60},10+i*.017,.017)
   return
 }
 if(['taxiBeside','taxiPassing','taxiClear'].includes(name)){
   const cab=Object.assign(vehicle('cab6','taxi',-179,5.5,Math.PI),{driver:p.id})
   const sedan=vehicle('cab2','car',-181.65,3.15)
   w.cars=[cab,sedan];w.people=[];w.hour=15
   for(let i=0;i<(name==='taxiClear'?56:name==='taxiPassing'?25:1);i++)step(w,{local:{go:1}})
   if(name==='taxiClear' && cab.x>sedan.x-4.78)throw Error('Taxi blocked by other lane')
   for(let i=0;i<3;i++)draw(w,p,{first:false,yaw:0,pitch:-.07,fps:60},10+i*.017,.017)
   return
 }
 if(['tesla','cybertruck','teslaCab','truckCab','truckRear','electricPair'].includes(name)){
   const type=name.startsWith('tesla')?'tesla':'cybertruck'
   const cab=name.endsWith('Cab')
   const c=vehicle('ev-'+type,type,-245,3,0)
   Object.assign(c,{driver:p.id,fast:true,v:16,auto:true})
   w.cars=[c];w.people=[];w.hour=15
   if(!cab)p.drone={x:name==='truckRear'?-249.5:-240,z:8.15,y:1.94,a:name==='truckRear'?-.87:-2.34}
   if(name==='electricPair'){
     w.cars.push(vehicle('ev-tesla','tesla',-245,6.7,0))
     p.drone={x:-237.5,z:11,y:3.4,a:-2.43}
   }
   for(let i=0;i<4;i++)draw(w,p,{first:cab,yaw:0,pitch:cab?0:name==='electricPair'?.29:.37,fps:60},10+i*.017,.017)
   return
 }
 if(['passenger','passengerSide','passengerDriver'].includes(name)){
   const c=vehicle('cab6','taxi',-245,3)
   const other=join(w,'other','Ana')
   const driving=name==='passengerDriver'
   Object.assign(c,{driver:driving?p.id:other.id,passenger:driving?other.id:p.id,v:8})
   w.cars=[c];w.people=[];w.hour=15
   step(w)
   for(let i=0;i<4;i++)draw(w,p,{first:true,yaw:driving?-1.31:name==='passengerSide'?1.28:0,pitch:0,fps:60},10+i*.017,.017)
   return
 }
 if(name==='snow' || name==='snowfall'){
   w.hour=13
   w.cloud=w.rain=Number(name==='snowfall')
   const q=point(regional,18650)
   p.drone=name==='snow'?{x:2230,z:-4260,a:-.55,y:385}:{...q,y:q.y+3}
   for(let i=0;i<4;i++)draw(w,p,{first:true,yaw:0,pitch:name==='snow'?-.07:.38,fps:60},10+i*.017,.017)
   return
 }
 const mountainStation={crossGrade:22951,ridge:16150,riverHigh:20100,eastAccess:0,highBend:16810,approachEast:3890}[name]
 if(mountainStation!==undefined){
   const q=point(regional,mountainStation)
   const a=name==='approachEast'?0:q.a
   const x=name==='approachEast'?3760:q.x-4*Math.sin(a),z=name==='approachEast'?3:q.z+4*Math.cos(a)
   const car=vehicle('park3','sport',x,z,a)
   car.driver=p.id
   car.pitch=Math.atan((height(x+2*Math.cos(a),z+2*Math.sin(a))-height(x-2*Math.cos(a),z-2*Math.sin(a)))/4)
   if(name!=='approachEast')car.floor=regional.id
   Object.assign(p,{x,z,a,y:car.y,floor:car.floor})
   w.cars=[car]
   w.people=[]
   w.hour=15
   for(let i=0;i<3;i++)draw(w,p,{first:false,yaw:0,pitch:.03,fps:60},10+i*.017,.017)
   return
 }
 if(['patrol','patrolNight','pursuit'].includes(name)){
   w.hour=name==='patrolNight'?22:16
   const c=vehicle('park3','sport',-289,-3)
   c.driver=p.id
   w.cars=[c];w.people=[]
   report(w,p,c,true)
   for(let i=0;i<300;i++)step(w)
   if(w.cars.length!==3)throw Error('Patrol did not arrive')
   if(name==='pursuit'){
     for(let i=0;i<86;i++)step(w,{local:{go:1}})
   }else{
     const unit=w.cars[1]
     p.drone={x:unit.x+4.15,z:unit.z+5.18,y:1.61,a:-2.24}
   }
   for(let i=0;i<4;i++)draw(w,p,{first:false,yaw:p.drone?0:Math.PI,pitch:p.drone?.41:-.06,fps:60},10+i*.017,.017)
   return
 }
 if(['tap','crash','fallingPole','panel','repaired','crumple'].includes(name)){
   const fence=name==='panel'
   const X=fence?-221:-256
   const c=vehicle('impact3','car',X+.24,3,Math.PI/2)
   w.cars=[c];w.people=[]
   Object.assign(c,{fast:true,driver:p.id,v:name==='tap'?3:44})
   for(let i=0;i<60&&c.v>0;i++)step(w)
   const soft=name==='tap'
   if(c.v!==0||!!c.dents===soft||!!Object.keys(w.broken).length===soft)throw Error('bad collision')
   for(let i=0;i<(name==='fallingPole'?14:34);i++)step(w)
   if(name==='repaired'){p.cash=100;command(w,p,'repair')}
   const near=name==='crumple'||name==='repaired'
   p.drone={x:X+(near?3.3:7.8),z:near?10.9:12.3,y:near?1.45:3.75,a:near?-2.4:-2.72}
   for(let i=0;i<4;i++)draw(w,p,{first:false,yaw:0,pitch:near?.354:.2,fps:60},10+i*.017,.017)
   return
 }
 if(['railHit','railBack','curb','fleet','slide','cabBody','sportBody','suvBody'].includes(name)){
   w.people=[]
   w.hour=15
   const c=vehicle('park3','sport',-264,3,Math.PI/2)
   w.cars=[c]
   Object.assign(c,{driver:p.id,fast:true,v:7})
   if(name.startsWith('rail')){
     const q=point(inner,296)
     Object.assign(c,q,{a:q.a-.49,floor:inner.id,v:32})
     for(let i=0;i<50&&!c.impact;i++)step(w,{local:{go:1}})
     if(!c.impact||!c.v||!c.recovery)throw Error('No rebound')
     const after=name==='railBack'
     if(after) for(let i=0;i<35;i++) step(w,{local:{go:1}})
     const r=nearby(c.x,c.z).find(h=>h.id===inner.id)
     if(!r||r.d>(after?1:9.5))throw Error('Bad deck position '+r?.d)
   } else if(name==='curb'){
     for(let i=0;i<19;i++)step(w)
     if(c.wheelsUp!==10)throw Error('Wrong wheel contact')
     p.drone={x:-259.4,z:10.2,y:1.08,a:-2.57}
   } else if(name==='slide'){
     Object.assign(c,{a:0,v:20,x:-208,z:1})
     for(let i=0;i<16;i++){
       step(w,{local:{turn:1,brake:1}})
       draw(w,p,{first:false,yaw:0,pitch:0,fps:60},9.4+i/30,1/30)
     }
   } else {
     Object.assign(c,vehicle(name==='suvBody'?'park8':'park3',name==='cabBody'?'taxi':name==='suvBody'?'car':'sport',-240,3,0))
     p.drone={x:-235.7,z:7.5,y:1.4,a:-2.34}
     if(name==='fleet'){
       w.cars=['taxi','sport','car','car'].map((type,i)=>vehicle(['cab0','park3','park8','park0'][i],type,-249+3.26*i,-2,1.19))
       p.drone={x:-242.4,z:9.8,y:2.48,a:-1.69}
     }
   }
   for(let i=0;i<4;i++)draw(w,p,{first:false,yaw:0,pitch:p.drone?(name==='fleet'?.375:.43):0,fps:60},10+i*.017,.017)
   return
 }
 const views = {
   islandDriver:[0,0,0], low:[0,0,0], cockpit:[0,0,0], instruments:[0,0,-.32], passenger:[0,-1.34,-.09], window:[0,1.57,.1], rear:[0,Math.PI,.08],
   sport:[3,0,0], suv:[8,0,0], night:[4,0,0], taxi:[12,0,0], turn:[4,.5,-.04], mirror:[0,-.62,.16]
 }[name]
 const street=(x,z,a,pitch=0)=>[x,z,a,height(x,z)+1.59,pitch]
 const deck=(path,s,h=1.64,pitch=-.035)=>{const p=point(path,s);return [p.x-2.7*Math.sin(p.a),p.z+2.7*Math.cos(p.a),p.a,p.y+h,pitch]}
 let [x,z,a,y=0,pitch=0,hour=16]=name==='islandDriver'?[-604.6,7,Math.PI/2]:views?[-228,3,0,0,views[2],name==='night'?22:16]:{
 waterfalls:[-20,-2570,-1.52,113,-.32,15], waterfallPool:[53,-2935,-Math.PI/2,121,.1,15],
 nova:[643,781.5,0],localRoad:[680,752,.7,58,-.63],mills:[1100,995,1.57,26,-.29],sora:[-203,-990,.38,54,-.55],lima:[-810,180,2.25,25,-.42],central:[0,256,-1.57,78,-.41],sixLanes:[-276,1,-.08,14,-.42],
 gold:[-76,101,2.88,1.82,.031,17.58],quaySun:[74,64,2.91,1.97,-.036,17.48],quayDusk:[74,64,2.91,1.97,-.036,18.41],blue:[-224,5,-.13,1.73,-.05,18.38],dusk:[-78,-3,2.96,1.63,-.02,17.57],midday:[-314,-16.5,0,1.74,-.033,12],wetBlue:[-224,5,-.13,1.73,-.05,18.32],wetCars:[-157,8,2.48,1.56,-.13,21],paintCar:[-157,8,2.53,1.37,-.086,16],glazing:[-216,-7,0.31,1.65,.29],wetStreets:[-256,-3,0,1.8,-.06,21],
 avenueGrade:[-402,52,Math.PI/2,6.8,-.14],signalWest:[-366,-2.9,Math.PI,2.45,-.052],trafficGrade:[-261,-197,0,8.7,-.175],slopeView:[-804,-3,Math.PI,11.34,-.132],newRoad:deck(inner,1108,5.6,-.136),westGrade:[-1189,203,0,7.63,-.11],riverBend:deck(inner,1395,73,-.56),
 downhill:street(-843,-3,Math.PI,-.082),signal2:street(-375,-3,Math.PI,-.008),hillside:street(-402,-134,-Math.PI/2,-.042),residential:street(-435,-197,0,-.035),sideStreet:street(-183,-203,Math.PI,-.004),southbound:street(-405,43,Math.PI/2,-.078),summit:street(-1160,197,Math.PI,-.006),incline2:street(-993,-203,Math.PI,-.058),bend1:deck(inner,1330),bend2:deck(inner,3200),bend3:deck(outer,1950),bend4:deck(outer,5860),bend5:deck(outer,7590),bend6:deck(inner,3770),high:deck(outer,6110,131,-.68),
 slopes:street(-633,-3,Math.PI,.018),crest:street(-779,-3,Math.PI,-.045),valley:street(-1027,-3,Math.PI,.017),reslope:street(-403,-67,-Math.PI/2,.026),crosshill:street(798,383,Math.PI/2,-.04),signal:street(-351,-3,Math.PI,-.022),traffic:street(-240,-197,0),lights:street(-430,3,0),speed:street(-926,-3,Math.PI),grade:street(-714,-3,Math.PI),curve:deck(outer,743),curve2:deck(outer,1100),curve3:deck(inner,1090),sweep:deck(outer,1490,92,-.53),skycurve:deck(inner,1090,146,-.72),
 approach:[-630,-3,Math.PI,1.38,-.017],ramp:[-671,-2,-Math.PI/2,1.66,.038],rampSide:[-651,-2,-2.58,2.82,-.047],rampHigh:[-1438,-4,Math.PI,1.64,.005],rampSky:[-634,85,-1.95,68,-.76],mergeWest:[-630,218,1.32,13.0,.012],mergeEast:[1428,-227,-1.32,42.8,.022],rampReverse:[-596,411,-1.57,13.77,-.034],rampNight:[639,3,.06,19.63,-.04,22],advance:[-531,-3,Math.PI,1.64,-.031],
 frontYard:[-311,-5,-2.02,1.84,.065],resident:[-317,-10,-1.92,1.65,.095],houseRow:[-301,-14,-2.94,2.1,.052],villaNight:[-311,-5,-2.02,1.84,.065,21],garageLane:[-397,2,-1.76,6.3,-.19],boulevardWest:[-286,2,-.075,1.7,-.047],boulevardNight:[-224,5,-.13,1.73,-.05,21],rush:[-269,9,-.2,2.25,-.11],wetMarket:[-220,-5,.31,1.75,-.086,21],wetDay:[-220,-5,.31,1.75,-.086,16],wetLow:[-220,-5,.31,1.75,-.086,16],promenade:[-75,24,1.53,1.68,-.023],bend:[-579,11,-2.44,4.5,-.17],margin:[-327,-65,1.27,2,-.07],lake:[-88,102,-1.37,3,-.07],
 portal:[247,3,0,4.62,.1],hillCross:[397,25,-1.92,18.4,-.13],junction:[-217,-7,0.38,2.3,-.10],avenue:[-219,-9,.45,5,-.23],bay:[-186,6,.24,2.5,-.13],backstreet:[-411,160,1.31,2,-.075],bridgeEast:[-78,214,-.38,2.6,-.08],uptown:[-413,225,-1.15,3.2,-.11],incline:[181,-5,.32,2.8,-.1],arcade:[-197,14,.2,1.64,.06],bank:[-79,143,-1.34,2.3,-.07],junctionNight:[-217,-7,.38,2.3,-.10,22],junctionLow:[-217,-7,.38,2.3,-.10],alley:[-209,51,-1.3,2.1,-.1],
 garden:[-622,68,2.88,1.7,-.075],entrance:[-810,102,-.36,1.69,.035],entryPath:[-1092,12,1.98,1.68,.043],lawnWalk:[-822,91,3.08],lawnNight:[-811,91,3.01,1.68,-.07,22],lawnLow:[-811,91,3.01,1.68,-.07],green:[-811,91,3.01,1.68,-.07],hillGarden:[267,269,-.83,6.94,.075],grass:[-825,85,3.05,1.34,-.39],gardenLow:[-622,68,2.88,1.7,-.075],gardenNight:[-622,68,2.88,1.7,-.075,22],gardenWalk:[-622,68,2.88],
 island:[-600,3,Math.PI/2,1.54,-.048],islandSide:[-593,14,2.02,2.7,-.155],islandReverse:[-596,190,-Math.PI/2,1.52,-.068],islandClose:[-600,10,Math.PI/2,1.54,-.059],islandNight:[-600,3,Math.PI/2,1.55,-.06,21],islandSlope:[198,600,0,1.55,.04],islandCross:[-584,1,2.48,8,-.34],islandBend:[-600,387,Math.PI/2,3.4,-.15],islandRain:[-600,3,Math.PI/2,1.54,-.048],
 fall:[-224.7,3,-Math.PI/2],rise:[-224.7,3,-Math.PI/2],casual:[-313,-16.5,0],rain:[-230,-3,.24,2.7,-.15,17],panorama:[-71,77,-.78,2.5,.072],bikes:[-159,8,1.65,1.5,-.15],home:[643,781.5,0],street:[-208,-4,.5,3.8,-.24],quay:[-77,55,-.43],river:[-40,54,-.94,4.5,-.1],cars:[-165,7,2.34,1.6,-.12],drive:[-113,-5.6,0],shops:[-270,-12,.55,2,-.08],park:[-78,112,-1.1],dark:[-159,-13,-.21,2,-.04,21],cafe:[-150,-9,-.32,2.1,-.08],cross:[-186,9,-2.65,3,-.16],viaduct:[-43,675,-1.05,4.5,.04]
 }[name];Object.assign(p,{x,z,a,y:height(x,z)});w.hour=hour
 if(name==='fall'||name==='rise'){
  let car=w.cars.find(c=>c.id==='cab4')
  Object.assign(car,{v:11,x:p.x-3.2})
  for(let i=0;i<(name==='fall'?28:80);i++)step(w)
  if(!!p.fall!==(name==='fall'))throw Error('unexpected fall state')
 }
 if(y){p.drone={x,z,a,y};p.x=-313;p.z=-16}
 if(name.startsWith('wet')||name==='rain'||name==='islandRain'){w.rain=1;w.cloud=1} if(name==='drive'||views) Object.assign(w.cars[views?.[0]||0],{driver:'local',x,z,a,v:views?21:0,steer:name==='turn'?.48:0,ai:false})
 for(let i=0;i<3;i++)draw(w,p,{first:!!views,yaw:views?views[1]:name==='casual'?2.51:0,pitch:pitch+(y?.52:0),fps:60},10+i*.017,.017)
}
`,
      }),
    );
    await p.goto((process.env.VC_URL || 'http://127.0.0.1:8914') + '/game/hydratation-city/');
    await p.waitForLoadState('networkidle');
    if(errors.length) throw Error(errors.join("\n"));
    await p.evaluate(async () => {
      const T = await import('three');
      const { automobile, disposeActor, twoWheeler, person, Batch } = await import('./models.js');
      const { distantRoadCar } = await import('./road-cars.js');
      const { distantClassic } = await import('./classic-body.js');
      const { distantMotorcycle } = await import('./motorcycle.js');
      const checkGeometry = (actor, type) => {
        let vertices = 0;
        actor.traverse((mesh) => {
          if (!mesh.isMesh) return;
          vertices += mesh.geometry.attributes.position.count;
          for (const attribute of Object.values(mesh.geometry.attributes)) {
            if (!attribute.array.every(Number.isFinite)) throw Error(type + ' invalid geometry');
          }
        });
        if (!vertices) throw Error(type + ' empty model');
        return vertices;
      };
      const sportsCars = ['lancer', 'supra', 'gtr', 'rx7'];
      for (const type of ['car', 'sport', 'suv', 'fordGT', 'hilux', 'cybertruck', 'taxi', 'maverick', ...sportsCars]) {
        const parent = new T.Group();
        const color = type === 'maverick' ? 0xf08116 : 0x395c88;
        const near = automobile(parent, color, 'HC 7755', type);
        const distant = type === 'maverick' ? distantClassic : distantRoadCar;
        const far = distant(parent, new Batch(), type, color);
        if (checkGeometry(far, type) * 10 > checkGeometry(near, type)) throw Error(type + ' distant mesh');
        if (!near.userData.bulbs || !near.userData.brake.children.length) throw Error(type + ' lights');
        if (near.userData.wheels.length !== 4 || near.userData.wheels.some(w => w.position.y !== w.userData.radius))
          throw Error(type + ' tyre contact');
        if (type === 'rx7') {
          const { popUp, lampHinge } = near.userData;
          popUp(false, 0);
          if (lampHinge.rotation.z !== 0) throw Error('RX-7 lights should be folded');
          popUp(true, 0.1);
          const opening = lampHinge.rotation.z;
          popUp(true, 1);
          if (!(opening > 0 && opening < lampHinge.rotation.z)) throw Error('RX-7 lights failed to rise');
          popUp(false, 1);
          if (lampHinge.rotation.z !== 0) throw Error('RX-7 lights did not retract');
        }
        disposeActor(near);
        disposeActor(far);
      }
      console.log('PASS fleet geometry, lights and distant meshes');
      for (const courier of [false, true]) {
        const moto = twoWheeler(new T.Group(), true, 0x224a6b, courier);
        const far = distantMotorcycle(new T.Group(), new Batch(), 0x224a6b, courier, 0xccdee7);
        if (checkGeometry(far, 'moto') * 10 > checkGeometry(moto, 'moto')) throw Error('Distant motorcycle');
        disposeActor(far);
        if (!moto.userData.bulbs || !moto.userData.brake.children.length) throw Error('Motorcycle lights');
        const { frame, wheels, balance } = moto.userData;
        const rider = person(frame, 2, 0xc4c5b7, null, false, false, 'helmet');
        rider.userData.pose(0, 0, true);
        for (const lean of [-0.56, 0, 0.56]) {
          for (const lift of [-0.5, 0, 0.62]) {
            balance(lean, lift);
            const [rear, front] = wheels.map(w => w.getWorldPosition(new T.Vector3()).y - 0.27 * Math.cos(lean) - 0.07);
            if (Math.abs(Math.min(rear, front)) > 1e-6 || Math.abs(front - rear - 1.42 * Math.sin(lift) * Math.cos(lean)) > 1e-6)
              throw Error('Motorcycle tyre contact');
            if (rider.getWorldQuaternion(new T.Quaternion()).angleTo(frame.getWorldQuaternion(new T.Quaternion())) > 1e-6)
              throw Error('Rider detached');
          }
        }
        disposeActor(moto);
      }
      console.log('PASS motorcycle tyre contact and rider transform');
      const { cockpit } = await import('./cockpit.js');
      const camera = new T.PerspectiveCamera();
      for (const passenger of [true,false]) for (const type of ['car', 'sport', 'suv', 'taxi','tesla','model3','modely','vezel','cybertruck','fordGT','hilux', ...sportsCars]) {
        const car = automobile(new T.Group(), 0x114488, 'HC 1234', type, true);
        const seat = cockpit(car, passenger);
        car.position.set(31, 7, -103);
        car.rotation.set(0.035, -1.14, 0.12, 'YXZ');
        const pose = (yaw) => {
          seat.update(camera, { type, v: 16, steer: 0 }, yaw, 0, 0.033);
          car.updateMatrixWorld(true);
          const dir = camera
            .getWorldDirection(new T.Vector3())
            .applyQuaternion(car.quaternion.clone().invert());
          if (Math.abs(Math.atan2(dir.z, dir.x) - yaw) > 1e-6) throw Error(type + ' seat orientation');
          const local = car.worldToLocal(camera.position.clone());
          if (Math.abs(local.x) > 0.15 || Math.abs(local.z) > 0.43 || (!yaw && local.z * (passenger ? -1 : 1) < 0.36))
            throw Error(type + ' camera outside selected seat');
          const transforms = [];
          car.traverse((o) => transforms.push(...o.matrixWorld.elements));
          return transforms;
        };
        const forward = pose(0);
        for (const yaw of [-1.57, 1.57, 3.14, 0]) {
          if (pose(yaw).some((n, i) => Math.abs(n - forward[i]) > 1e-6))
            throw Error(type + ' cabin moved with camera');
        }
        seat.dispose();
        disposeActor(car);
      }
    });
    console.log('PASS driver and passenger viewpoints and fixed cabin geometry on all tested body styles');
    for (let name of process.argv.length > 2
      ? process.argv.slice(2)
      : ['home', 'quay', 'cars', 'street', 'drive', 'cockpit', 'bikes', 'dark', 'rain', 'viaduct']) {
      await p.evaluate((name) => window.show(name), name);
      await p.locator('#city').screenshot({ path: out + '/' + name + '.png' });
      console.log(name);
    }
    if (errors.length) throw Error(errors.join('\n'));
  } finally {
    await b.close();
  }
})();
