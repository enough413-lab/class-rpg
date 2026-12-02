const TEACHER = Object.freeze({
 id:'returningTeacher', x:660, y:512, w:65, h:140, access:{x:610,y:545},
 label:'담임 선생님', action:'이야기하기', kind:'firstClass'
});
const TIMETABLE = Object.freeze({
 id:'classTimetable', x:950, y:500, access:{x:950,y:552},
 label:'칠판 시간표', action:'시간표 보기', kind:'firstClass'
});
const NOTICE = {x:898,y:246,w:104,h:78};
const PIECES = [
 {id:'pond',label:'연못',colors:['#78a89c','#648ca3'],symbol:'≈'},
 {id:'classroom',label:'교실',colors:['#eec68a','#906847'],symbol:'▤'},
 {id:'bookshelf',label:'책장',colors:['#daae86','#865f61'],symbol:'▥'},
 {id:'garden',label:'화단',colors:['#b7c17e','#536e4d'],symbol:'✿'}
];

function pieceArt(piece) {
 const icon=piece?.symbol||'?';
 const [paper,ink]=piece?.colors||['#efe2c7','#7b6b56'];
 return '<span aria-hidden="true" style="display:grid;place-items:center;aspect-ratio:1.6;border-radius:7px;border:1px solid '+ink+';background:'+paper+';color:'+ink+';font-size:clamp(1.4rem,5vw,2rem)">'+icon+'</span>';
}

export function createFirstClass({opening,talk,book,overlay}) {
 function available(){
  const {step,legacy}=opening();
  return step===7||legacy;
 }

 function timetable(){
  talk('칠판 시간표','열린 수업\n학교 지도',[
   {label:'학교 지도 수업 듣기',run:()=>fitMap([])},
   {label:'닫기'}
  ]);
 }

 function fitMap(placed,error=''){
  const at=placed.length;
  const hints=['햇살이 들어오는 곳. 첫 조각을 골라.','잎사귀 표시가 있는 곳. 다음 조각을 골라.'];
  book('학교 지도',`
   <p>${at===2?'지도가 이어졌다.':hints[at]}</p>
   <div aria-label="지도 빈자리" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;max-width:18rem;margin:auto">
    ${[0,1].map(i=>`<div aria-label="${placed[i]?.label||'빈자리'}">${pieceArt(placed[i])}</div>`).join('')}
   </div>
   ${at<2?`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:12px">
    ${PIECES.filter(piece=>!placed.includes(piece)).map(piece=>`<button class="life-choice" type="button" data-first-map-piece="${piece.id}">${pieceArt(piece)}${piece.label}</button>`).join('')}
   </div><p role="status">${error}</p>`:'<button type="button" class="life-choice" data-first-map-done>지도 뒤집기</button>'}
  `);
  const panel=overlay();
  for(const button of panel.querySelectorAll('[data-first-map-piece]')){
   button.onclick=()=>{
    const piece=PIECES.find(item=>item.id===button.dataset.firstMapPiece);
    const match=piece?.id===['classroom','garden'][at];
    fitMap(match?[...placed,piece]:placed,match?'':'이 칸의 표시를 다시 봐.');
   };
  }
  const finish=panel.querySelector('[data-first-map-done]');
  if(finish)finish.onclick=found;
  (finish||panel.querySelector('[data-first-map-piece]'))?.focus({preventScroll:true});
 }

 function found(){
  talk('담임 선생님','지도 완성! 화단 조각 뒤에 뭐가 적혀 있네.\n“씨앗은 남겨 둘게. 길이 열리면 같이 심자.”',[
   {label:'지도 덮기'}
  ],'firstClassTeacher');
 }

 function handle(target){
  if(!available())return false;
  if(target.id===TEACHER.id){
   talk('담임 선생님','창문에 불빛이 보여서 돌아왔어.\n네가 연 교실에서 다시 수업을 할 수 있겠다.\n칠판에 첫 수업을 적어 뒀어.',[{label:'알겠어요'}],'firstClassTeacher');
   return true;
  }
  if(target.id!==TIMETABLE.id)return false;
  timetable();
  return true;
 }

 function draw(g){
  if(!available())return;
  const {x,y,w,h}=NOTICE;
  g.save();
  g.fillStyle='#252d2a99';g.fillRect(x+3,y+4,w,h);
  g.fillStyle='#fff4cc';g.fillRect(x,y,w,h);
  g.fillStyle='#ad7355';g.fillRect(x+w/2-5,y-4,10,8);
  g.strokeStyle='#8c7156';g.lineWidth=3;
  for(let row=1;row<=3;row++){
   g.beginPath();g.moveTo(x+14,y+row*18);g.lineTo(x+w-14,y+row*18);g.stroke();
  }
  g.beginPath();g.moveTo(x+w*.55,y+10);g.lineTo(x+w*.55,y+h-13);g.stroke();
  g.restore();
 }

 function targetAt(x,y){
  if(!available())return null;
  if(x>=NOTICE.x&&x<=NOTICE.x+NOTICE.w&&y>=NOTICE.y&&y<=NOTICE.y+NOTICE.h)return TIMETABLE;
  if(Math.abs(x-TEACHER.x)<=TEACHER.w/2&&y>=TEACHER.y-TEACHER.h&&y<=TEACHER.y)return TEACHER;
  return null;
 }

 return {
  handle,draw,targetAt,
  targets:()=>available()?[TEACHER,TIMETABLE]:[],
  actor:()=>available()?TEACHER:null
 };
}
