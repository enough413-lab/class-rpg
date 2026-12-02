export const DISCOVERY_PIECES = Object.freeze(['seed','branch','sign']);

const SEED = {id:'mapSeed', x:365,y:625,label:'작은 씨앗',action:'살펴보기',kind:'discovery'};
const TASKS = [
 {...SEED,piece:'seed',name:'씨앗에 물 주기',action:'물 주기',gesture:'water',result:'새싹 옆에서 지도 조각을 찾았다.'},
 {id:'mapBranch',x:620,y:749,access:{x:576,y:768},piece:'branch',name:'가지 치우기',label:'길을 막은 가지',action:'치우기',kind:'discovery',gesture:'branch',result:'좁은 길이 열렸다. 담 옆에서 지도 조각을 찾았다.'},
 {id:'mapSign',x:897,y:675,piece:'sign',name:'표지판 세우기',label:'넘어진 표지판',action:'세우기',kind:'discovery',gesture:'branch',result:'표지판을 세웠다. 틈에서 지도 조각을 찾았다.'}
];
const ROUTE = [[260,548],[269,660],[432,735],[590,749],[644,751],[720,760],[897,675],[1100,675],[1248,608],[1360,570]];
const SCHOOL = {id:'mapSchool',x:1360,y:570,access:{x:1344,y:576},label:'지도에 표시된 길 끝',action:'다가가기',kind:'discovery'};
const HEDGE=[{x:597,y:651,w:46,h:73},{x:597,y:780,w:46,h:69}];
const GUIDE=['내 방에서 걸어 보기','서랍이나 선반 살펴보기','문으로 나가기'];
const inBox=(x,y,box)=>x>=box.x&&x<box.x+box.w&&y>=box.y&&y<box.y+box.h;

export function readDiscoveryPieces(value){
 if(!Array.isArray(value)||value.length>DISCOVERY_PIECES.length||
  value.some((piece,i)=>!DISCOVERY_PIECES.includes(piece)||(i>0&&DISCOVERY_PIECES.indexOf(value[i-1])>=DISCOVERY_PIECES.indexOf(piece))))throw Error('Invalid school map pieces');
 return [...value];
}

export function blocksDiscoveryPath(x,y,branchCleared){
 return x<80||x>1520||y<488||y>990||HEDGE.some(box=>inBox(x,y,box))||
  !branchCleared&&inBox(x,y,{x:597,y:724,w:46,h:56});
}

export function createSchoolDiscovery({mode,state,mutate,talk,book,arrive,toast,animate,walkTo}){
 let guideStep=0,walked=0,leftRoom=false;
 function active(){
  const {opening,scene}=state();
  if(opening.legacy||opening.step!==0||!['room','campus'].includes(scene))return false;
  return mode==='start'||mode==='resume'&&Array.isArray(opening.discovery);
 }
 const pieces=()=>state().opening.discovery;
 const complete=()=>pieces()?.length===DISCOVERY_PIECES.length;
 const roomGuide=()=>active()&&state().scene==='room'&&!pieces()&&!leftRoom;
 const routeArchive=()=>['start','resume'].includes(mode)&&!state().opening.legacy&&state().opening.step>=1;
 const goal=()=>roomGuide()?GUIDE[guideStep]:state().scene!=='campus'?'':!pieces()?'집 앞의 작은 씨앗 살펴보기':complete()?'완성된 지도를 따라가기':`지도 조각 ${pieces().length}/${DISCOVERY_PIECES.length}`;

 function targets(){
  if(!pieces())return [SEED];
  if(complete())return [SCHOOL];
  return TASKS.filter(task=>!pieces().includes(task.piece));
 }

 function followGuide(distance){
  if(roomGuide()&&guideStep===0&&(walked+=distance)>=24)guideStep=1;
 }
 function useRoomItem(){
  if(roomGuide())guideStep=2;
 }
 function enterScene(scene){
  if(scene==='campus'&&active())leftRoom=true;
 }
 function resetGuide(){guideStep=0;walked=0;leftRoom=false;}

 function drawMap(found=false){
  const line=ROUTE.map(([x,y])=>[Math.round(x*.3125),Math.round(y*.31)-68].join(',')).join(' ');
  book(found?'첫 등굣길 지도':'완성된 지도',`<svg class="life-map-canvas" viewBox="0 0 500 330" role="img" aria-label="내 집에서 표지판을 지나 ${found?'봄빛 학교':'오른쪽 길 끝'}로 가는 지도">
 <rect width="500" height="330" fill="#f1e0b3"/>
 <path d="M22 205 Q90 222 156 210T261 231M310 92 Q387 117 468 93M54 107 Q97 92 139 106" fill="none" stroke="#d7cf9a" stroke-width="3" stroke-linecap="round"/>
 <polyline points="${line}" fill="none" stroke="#a6804e" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="10 10"/>
 <g stroke="#574734" stroke-width="3" stroke-linejoin="round">
  <path d="M62 98h38v29H62z" fill="#f7dfad"/><path d="m56 102 25-23 25 23z" fill="#af7358"/><path d="M77 111h10v16H77z" fill="#816447"/>
  <path d="M279 131v-30" fill="none" stroke-width="5"/><path d="M258 99h33l8 7-8 7h-33z" fill="#ddb47b"/>
  ${found?'<path d="M404 102h42v22h-42z" fill="#f7dfad"/><path d="m400 104 25-20 25 20z" fill="#af7358"/><path d="M421 112h8v12h-8z" fill="#816447"/>':'<path d="m425 83 14 14-14 14-14-14z" fill="#f5ce73"/>'}
 </g>
 <g fill="#514337" text-anchor="middle" font-family="SchoolLifeText,sans-serif" font-size="20">
  <text x="81" y="159">내 집</text><text x="279" y="171">표지판</text><text x="425" y="156">${found?'봄빛 학교':'길 끝'}</text>
  ${found?'':'<text x="425" y="104">?</text>'}
 </g></svg><p>${found?'집에서 표지판을 지나 학교로 이어지는 길.':'화살표가 가리키는 쪽으로 걸어가. 길 끝에 표시가 있어.'}</p>`);
 }

 function openGuide(){
  if(roomGuide()){
   talk('방에서 익히는 조작','방향키나 화면의 화살표로 걸어. 바닥을 눌러도 갈 수 있어.\n물건이나 문 가까이에서 E 또는 화면에 뜨는 행동 버튼을 눌러.',[{label:'닫기'}]);
  }else if(complete())drawMap();
  else if(pieces()){
   book('지도 조각',`<p>지도 조각 ${pieces().length}/${DISCOVERY_PIECES.length} · 원하는 순서로 모아.</p><ul>${TASKS.map(task=>`<li>${task.name} · ${pieces().includes(task.piece)?'찾음':'아직'}</li>`).join('')}</ul>`);
  }else talk('집 앞의 씨앗','씨앗 위에 물음표가 떠 있다. 다가가서 살펴봐.',[{label:'닫기'}]);
 }

 function approach(position){
  if(state().scene==='campus'&&active()&&complete()&&Math.hypot(position.x-SCHOOL.x,position.y-SCHOOL.y)<45)arrive();
 }
 function handle(target,position){
  if(state().scene!=='campus'||!active()||target.kind!=='discovery')return false;
  if(target.id===SCHOOL.id){
   if(complete()){
    if(Math.hypot(position.x-SCHOOL.x,position.y-SCHOOL.y)<45)arrive();
    else walkTo(SCHOOL.access);
   }
   return true;
  }
  if(!pieces()&&target.id===SEED.id){
   talk('씨앗 옆 쪽지','집 앞에 있는 지도 조각을 모아 봐.\n이어 붙이면 길 끝에 무엇이 있는지 알 수 있어.',[
    {label:'조각 찾기',run:()=>{if(active()&&state().scene==='campus'&&!pieces())mutate(s=>{s.opening.discovery=[];});}},
    {label:'나중에'}
   ]);
   return true;
  }
  const task=TASKS.find(task=>task.id===target.id);
  if(!task||!pieces()||pieces().includes(task.piece))return true;
  if(!mutate(s=>{s.opening.discovery=DISCOVERY_PIECES.filter(piece=>piece===task.piece||s.opening.discovery.includes(piece));}))return true;
  animate(task);
  toast(complete()?task.result+' 지도가 완성됐다!':task.result);
  return true;
 }

 function draw(g,backdrop){
  g.fillStyle='#96ad62';g.fillRect(0,0,1600,1067);
  g.lineJoin='round';g.lineCap='round';
  g.strokeStyle='#be9b61';g.lineWidth=61;traceRoute(g);g.stroke();
  g.strokeStyle='#e7b97b';g.lineWidth=48;traceRoute(g);g.stroke();
  if(backdrop?.naturalWidth){
   const sx=backdrop.naturalWidth/400,sy=backdrop.naturalHeight/267;
   g.drawImage(backdrop,8*sx,54*sy,91*sx,93*sy,32,216,364,372);
  }
  g.fillStyle='#6b884b';
  for(const [x,y] of [[90,760],[480,570],[552,832],[738,560],[1010,806],[1220,600],[1480,780]]){
   g.beginPath();g.ellipse(x,y,18,6,0,0,Math.PI*2);g.fill();
  }
  for(const hedge of HEDGE)drawHedge(g,hedge);
  drawSeed(g,pieces()?.includes('seed'));
  if(!pieces()?.includes('branch')){
   g.strokeStyle='#76503a';g.lineWidth=10;
   g.beginPath();g.moveTo(596,770);g.lineTo(639,728);g.moveTo(618,746);g.lineTo(620,727);g.stroke();
  }
  drawSign(g,pieces()?.includes('sign'));
  if(complete()){
   g.fillStyle='#e6c889';g.beginPath();g.ellipse(SCHOOL.x,SCHOOL.y,30,19,0,0,Math.PI*2);g.fill();
   marker(g,SCHOOL.x,SCHOOL.y-48,'↓');
  }else if(!pieces())marker(g,SEED.x,SEED.y-58,'?');
  else for(const target of targets())marker(g,target.x,target.y-48,'·');
 }

 return {active,goal,complete,targets,handle,draw,drawMap,approach,
  roomGuide,routeArchive,followGuide,useRoomItem,enterScene,resetGuide,openGuide,
  blocks:(x,y)=>blocksDiscoveryPath(x,y,pieces()?.includes('branch'))};
}

function traceRoute(g){
 g.beginPath();g.moveTo(...ROUTE[0]);
 for(const point of ROUTE.slice(1))g.lineTo(...point);
}

function drawHedge(g,box){
 for(let y=box.y;y<box.y+box.h;y+=16){
  g.fillStyle='#507344';g.beginPath();g.ellipse(box.x+23,y+8,26,13,0,0,Math.PI*2);g.fill();
  g.fillStyle='#749352';g.beginPath();g.ellipse(box.x+19,y+4,20,10,0,0,Math.PI*2);g.fill();
 }
}

function drawSeed(g,sprouted){
 g.fillStyle='#735642';g.beginPath();g.ellipse(SEED.x,SEED.y-4,24,13,0,0,Math.PI*2);g.fill();
 if(!sprouted){
  g.fillStyle='#f4d384';g.fillRect(SEED.x-4,SEED.y-10,10,7);
  return;
 }
 g.fillStyle='#396747';g.fillRect(SEED.x-2,SEED.y-33,4,25);
 for(const [dx,dy,angle] of [[-9,-25,.6],[9,-32,-.6]]){
  g.beginPath();g.ellipse(SEED.x+dx,SEED.y+dy,12,5,angle,0,Math.PI*2);g.fill();
 }
}

function drawSign(g,upright){
 g.save();g.translate(897,671);if(!upright)g.rotate(-1.15);
 g.fillStyle='#745540';g.fillRect(-4,-43,8,45);
 g.fillStyle='#be8c5e';g.fillRect(-25,-45,46,21);
 g.fillStyle='#684b35';g.beginPath();g.moveTo(-12,-37);g.lineTo(3,-37);g.lineTo(3,-42);g.lineTo(13,-34);g.lineTo(3,-26);g.lineTo(3,-31);g.lineTo(-12,-31);g.closePath();g.fill();
 g.restore();
}

function marker(g,x,y,label){
 g.save();
 g.fillStyle='#ffdb78';g.strokeStyle='#564038';g.lineWidth=3;
 g.beginPath();g.arc(x,y,18,0,Math.PI*2);g.fill();g.stroke();
 g.fillStyle='#49372f';g.font='700 26px SchoolLifeText, sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.fillText(label,x,y+1);g.restore();
}
