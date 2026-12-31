const teacherAdminFrame=document.getElementById('core');
let adminRewardStudentId=null,activityStudentId=null,activityPage=1,activityRequest=0;
function tcore(){try{return teacherAdminFrame.contentWindow}catch{return null}}
function escHtml(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]))}
function ensureAdminStyle(d){if(d.getElementById('teacherAdminStyle'))return;const s=d.createElement('style');s.id='teacherAdminStyle';s.textContent=`
.activity-pages{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:12px}.activity-pages .btn[aria-current="page"]{background:#6c63ff;color:white}.activity-pages .btn:disabled{opacity:.45;cursor:default}.activity-count{width:100%;font-size:12px;color:var(--muted);margin-bottom:4px}.admin-card{margin-top:16px}.admin-list{display:grid;gap:8px;margin-top:10px}.admin-row{padding:10px 11px;border:1px solid var(--line);border-radius:12px;background:#fff}.admin-row strong{display:block}.admin-meta{margin-top:3px;color:var(--muted);font-size:12px}.admin-filter{display:flex;gap:7px;align-items:center;margin-top:9px}.admin-filter select{flex:1}.submission-preview{margin-top:8px;padding:9px;border-radius:11px;background:#f8f7ff;border:1px solid #e4e1ff}.submission-preview img{cursor:zoom-in}.image-zoom{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:20px;background:#111a}.image-zoom img{max-width:min(100%,1000px);max-height:90vh;border-radius:16px;background:#fff}.activity-type{display:inline-block;padding:3px 7px;border-radius:999px;background:#f0efff;color:#5148d8;font-size:11px;font-weight:900}.activity-delta{margin-top:4px;font-size:12px;font-weight:900;color:#795a00}.rejected-pill{display:inline-block;margin-top:4px;padding:3px 7px;border-radius:999px;background:#fff0f3;color:#a33650;font-size:11px;font-weight:900}`;d.head.appendChild(s)}
function installRewardReason(d,w){if(w.__rewardReasonInstalled)return;w.__rewardReasonInstalled=true;const modal=d.getElementById('rewardModal'),gold=d.getElementById('rewardGold');if(!modal||!gold)return;const field=d.createElement('div');field.className='field';field.innerHTML='<label>지급 사유</label><input id="rewardReason" maxlength="120" placeholder="예: 수업 준비를 도와줌">';gold.closest('.field')?.after(field);const baseOpen=w.openRewardModal;if(typeof baseOpen==='function')w.openRewardModal=(id,...args)=>{adminRewardStudentId=id;const out=baseOpen(id,...args);d.getElementById('rewardReason').value='';return out};w.saveReward=async()=>{const xp=Math.max(0,Math.floor(+(d.getElementById('rewardXp')?.value||0))),goldAmount=Math.max(0,Math.floor(+(d.getElementById('rewardGold')?.value||0))),reason=d.getElementById('rewardReason')?.value?.trim()||'',msg=d.getElementById('rewardMsg'),btn=d.getElementById('rewardSaveBtn');if(!xp&&!goldAmount){if(msg){msg.className='error';msg.textContent='XP나 골드 중 하나는 입력해 주세요.'}return}if(!reason){if(msg){msg.className='error';msg.textContent='지급 사유를 입력해 주세요.'}return}btn.disabled=true;if(msg){msg.className='success';msg.textContent='지급하는 중...'}try{const{error}=await w.db.rpc('teacher_award_student_with_reason',{target_student:adminRewardStudentId,xp_amount:xp,gold_amount:goldAmount,p_reason:reason});if(error)throw error;w.closeRewardModal?.();const init=d.getElementById('initMsg');if(init){init.className='success';init.textContent=`${xp}XP와 ${goldAmount}G를 지급했어요. 학생에게도 알림이 가요.`}await Promise.all([w.loadStudents?.(),loadActivity(d,w)])}catch(e){if(msg){msg.className='error';msg.textContent=e?.message||String(e)}}finally{btn.disabled=false}}}
function enhanceSubmissionPreview(d){const root=d.getElementById('submissions');if(!root)return;root.querySelectorAll('.quest').forEach(card=>{if(card.classList.contains('submission-enhanced'))return;card.classList.add('submission-enhanced');const report=[...card.querySelectorAll('.muted')].find(x=>x.textContent?.includes('📝'));const img=card.querySelector('img');if(report||img){const box=d.createElement('div');box.className='submission-preview';if(report){box.appendChild(report);report.style.marginTop='0'}if(img){box.appendChild(img);img.style.maxHeight='260px';img.onclick=()=>{const z=d.createElement('div');z.className='image-zoom';z.innerHTML=`<img src="${img.src}" alt="확대 사진">`;z.onclick=()=>z.remove();d.body.appendChild(z)}}const actions=card.querySelector('.row');card.insertBefore(box,actions)}})}
async function loadRejected(d,w){const host=d.getElementById('adminRejectedList');if(!host)return;const{data,error}=await w.db.rpc('teacher_rejected_items');if(error){host.textContent='반려 목록을 불러오지 못했어요.';return}const rows=Array.isArray(data)?data:[];host.innerHTML=rows.length?rows.map(r=>`<div class="admin-row"><strong>${r.student_number}번 ${escHtml(r.student_name||'')} · ${r.kind==='reading'?'📚':'🏆'} ${escHtml(r.title)}</strong><div class="admin-meta">${escHtml(r.reason||'반려 사유 없음')}</div><span class="rejected-pill">재도전 ${Number(r.retry_count||0)}회</span></div>`).join(''):'<div class="muted">현재 반려 후 재도전 대기 중인 항목이 없어요.</div>'}
async function loadActivity(d,w,page=activityPage){
 const host=d.getElementById('adminActivityList');if(!host)return;
 const request=++activityRequest;
 const nav=d.getElementById('adminActivityPages');
 host.setAttribute('aria-busy','true');host.textContent='활동 기록을 불러오는 중…';if(nav)nav.replaceChildren();
 try{
 const{data,error}=await w.db.rpc('teacher_activity_log_page',{p_student_id:activityStudentId,p_page:page});
 if(request!==activityRequest)return;
 if(error||!data)throw error||new Error('응답 없음');
 activityPage=data.page;
 const labels={quest_approved:'퀘스트 승인',quest_rejected:'퀘스트 반려',reading_approved:'독후감 승인',reading_rejected:'독후감 반려',shop_purchase:'상점 구매',manual_reward:'수동 지급',manual_gold_recovery:'골드 회수'};const rows=Array.isArray(data.rows)?data.rows:[];host.innerHTML=rows.length?rows.map(r=>`<div class="admin-row"><span class="activity-type">${labels[r.event_type]||escHtml(r.event_type)}</span><strong>${r.student_number}번 ${escHtml(r.student_name||'')} · ${escHtml(r.title||'')}</strong><div class="admin-meta">${escHtml(r.detail||'')}</div>${Number(r.xp_delta||0)||Number(r.gold_delta||0)?`<div class="activity-delta">${Number(r.xp_delta||0)?`XP ${Number(r.xp_delta)>0?'+':''}${r.xp_delta}`:''} ${Number(r.gold_delta||0)?`· G ${Number(r.gold_delta)>0?'+':''}${r.gold_delta}`:''}</div>`:''}</div>`).join(''):'<div class="muted">아직 기록이 없어요.</div>'
 if(nav){
  nav.innerHTML=`<div class="activity-count" role="status">총 ${Number(data.total)}개 · ${data.page} / ${data.pages}페이지</div>`;
  const add=(label,target,disabled=false)=>{const b=d.createElement('button');b.type='button';b.className='btn';b.textContent=label;b.disabled=disabled;
   if(label===String(data.page))b.setAttribute('aria-current','page');
   b.onclick=async()=>{await loadActivity(d,w,target);d.getElementById('adminActivityCard')?.scrollIntoView({block:'start',behavior:'smooth'})};nav.appendChild(b)};
  add('이전',data.page-1,data.page<=1);
  const start=Math.max(1,Math.min(data.page-2,data.pages-4)),end=Math.min(data.pages,start+4);
  if(start>1){add('1',1);if(start>2)nav.append(' … ')}
  for(let i=start;i<=end;i++)add(String(i),i);
  if(end<data.pages){if(end<data.pages-1)nav.append(' … ');add(String(data.pages),data.pages)}
  add('다음',data.page+1,data.page>=data.pages);
 }
 }catch(e){if(request===activityRequest)host.textContent='활동 기록을 불러오지 못했어요. 새로고침을 눌러 주세요.'}
 finally{if(request===activityRequest)host.removeAttribute('aria-busy')}
}

async function ensureAdminCards(d,w){const col=d.querySelector('[data-records-mount]')||d.querySelector('.grid>div:nth-child(2)');if(!col||d.getElementById('adminActivityCard'))return;ensureAdminStyle(d);const rejected=d.createElement('section');rejected.className='card admin-card';rejected.innerHTML='<h2 style="margin:0">↩️ 반려·재도전 대기</h2><div class="muted">현재 다시 도전할 수 있는 반려 항목만 모아봐요.</div><div id="adminRejectedList" class="admin-list"></div>';col.appendChild(rejected);const activity=d.createElement('section');activity.id='adminActivityCard';activity.className='card admin-card';activity.innerHTML='<h2 style="margin:0">🧾 학생 활동 기록</h2><div class="muted">승인·반려·상점 구매·수동 지급·골드 회수를 한눈에 확인해요.</div><div class="admin-filter"><select id="activityStudentFilter"><option value="">전체 학생</option></select><button class="btn" id="activityRefresh">새로고침</button></div><div id="adminActivityList" class="admin-list"></div><nav id="adminActivityPages" class="activity-pages" aria-label="학생 활동 기록 페이지"></nav>';col.appendChild(activity);const sel=activity.querySelector('#activityStudentFilter');try{const{data}=await w.db.from('students').select('id,student_number,nickname').order('student_number');(data||[]).forEach(s=>{const o=d.createElement('option');o.value=s.id;o.textContent=`${s.student_number}번 ${s.nickname||''}`;sel.appendChild(o)})}catch{}sel.onchange=()=>{activityStudentId=sel.value?Number(sel.value):null;activityPage=1;loadActivity(d,w)};activity.querySelector('#activityRefresh').onclick=()=>Promise.all([loadRejected(d,w),loadActivity(d,w)]);await Promise.all([loadRejected(d,w),loadActivity(d,w)])}

function installGoldRecovery(d,w) {
  if(d.getElementById('goldRecoveryOpen')) return;
  const studentList=d.getElementById('students');
  const card=studentList?.closest('section.card');
  if(!card) return;
  const open=d.createElement('button');
  open.type='button';open.id='goldRecoveryOpen';open.className='btn danger';
  open.textContent='골드 회수';
  open.style.marginTop='10px';
  studentList.before(open);

  const modal=d.createElement('div');
  modal.id='goldRecoveryModal';
  modal.className='modal-backdrop hidden';
  modal.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="goldRecoveryTitle" style="max-height:90vh;overflow:auto;width:min(95vw,540px)">
    <h2 id="goldRecoveryTitle">골드 회수</h2>
    <p class="muted">선택한 학생마다 동일한 금액을 회수합니다. XP는 변경되지 않아요.</p>
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
      <label style="display:flex;gap:7px;align-items:center;font-weight:bold"><input type="checkbox" id="goldRecoveryAll" style="width:auto"> 전체 선택</label>
      <span id="goldRecoveryCount" class="muted" aria-live="polite">0명 선택</span>
    </div>
    <div id="goldRecoveryStudents" style="max-height:220px;overflow:auto;border:1px solid var(--line,#ddd);border-radius:12px;padding:6px"></div>
    <div class="field" style="margin-top:12px"><label for="goldRecoveryAmount">학생 1명당 회수할 골드</label><input type="number" id="goldRecoveryAmount" min="1" max="2147483647" step="1" inputmode="numeric" placeholder="예: 20"></div>
    <div class="field"><label for="goldRecoveryReason">회수 사유</label><input id="goldRecoveryReason" maxlength="120" placeholder="예: 잘못 지급된 골드 정정"></div>
    <div id="goldRecoveryMsg" class="muted" role="status" aria-live="polite"></div>
    <div class="row" style="margin-top:14px"><button type="button" class="btn" id="goldRecoveryCancel">취소</button><button type="button" class="btn danger" id="goldRecoverySave" disabled>회수하기</button></div>
  </div>`;
  d.body.appendChild(modal);
  const $=id=>d.getElementById(id);
  const host=$('goldRecoveryStudents'),all=$('goldRecoveryAll'),amount=$('goldRecoveryAmount'),
        reason=$('goldRecoveryReason'),msg=$('goldRecoveryMsg'),save=$('goldRecoverySave'),cancel=$('goldRecoveryCancel');
  let rows=[],busy=false,request=0;
  const checks=()=>Array.from(host.querySelectorAll('input[type=checkbox]'));
  const selected=()=>checks().filter(c=>c.checked).map(c=>rows.find(r=>String(r.id)===c.value)).filter(Boolean);
  function status(text,error=false){msg.className=error?'error':'muted';msg.textContent=text}
  function update(){
    const chosen=selected(),n=Number(amount.value);
    all.checked=checks().length>0&&chosen.length===checks().length;
    all.indeterminate=chosen.length>0&&chosen.length<checks().length;
    $('goldRecoveryCount').textContent=`${chosen.length}명 선택`;
    const valid=Number.isInteger(n)&&n>0&&n<=2147483647;
    const low=valid?chosen.filter(s=>Number(s.gold)<n):[];
    save.disabled=busy||!chosen.length||!valid||!reason.value.trim()||!!low.length;
    if(low.length)status(`${low.map(s=>s.student_number+'번').join(', ')} 학생의 골드가 부족해요. 금액이나 선택을 조정해 주세요.`,true);
    else if(chosen.length&&valid)status(`총 ${(chosen.length*n).toLocaleString('ko-KR')}G 회수 예정 · 1명당 ${n.toLocaleString('ko-KR')}G`);
    else status('');
  }
  function setBusy(on){busy=on;cancel.disabled=on;amount.disabled=on;reason.disabled=on;all.disabled=on;checks().forEach(c=>c.disabled=on);if(on)save.disabled=true;else update()}
  function close(){if(busy)return;request++;modal.classList.add('hidden');open.focus()}
  cancel.addEventListener('click',close);
  modal.addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy){e.preventDefault();close()}});
  all.addEventListener('change',()=>{checks().forEach(c=>c.checked=all.checked);update()});
  host.addEventListener('change',update);amount.addEventListener('input',update);reason.addEventListener('input',update);
  open.addEventListener('click',async()=>{
    const turn=++request;
    rows=[];host.textContent='학생 목록을 불러오는 중…';amount.value='';reason.value='';modal.classList.remove('hidden');
    setBusy(true);status('');$('goldRecoveryCount').textContent='0명 선택';all.checked=false;all.indeterminate=false;
    try {
      const {data,error}=await w.db.from('students').select('id,student_number,nickname,login_id,gold').order('student_number');
      if(turn!==request)return;
      if(error)throw error;
      rows=Array.isArray(data)?data:[];host.replaceChildren();
      for(const r of rows){
        const label=d.createElement('label');label.style.cssText='display:flex;align-items:center;gap:10px;padding:8px;border-bottom:1px solid var(--line,#eee);cursor:pointer';
        const cb=d.createElement('input');cb.type='checkbox';cb.value=String(r.id);cb.style.cssText='width:auto;flex:none';cb.setAttribute('aria-label',`${r.student_number}번 ${r.nickname||r.login_id} 선택`);
        const name=d.createElement('span');name.textContent=`${r.student_number}번 ${r.nickname||r.login_id}`;name.style.flex='1';
        const balance=d.createElement('b');balance.textContent=`${Number(r.gold).toLocaleString('ko-KR')}G`;
        label.append(cb,name,balance);host.appendChild(label);
      }
      if(!rows.length)host.textContent='등록된 학생이 없어요.';
    }catch(e){if(turn===request){host.textContent='학생 목록을 불러오지 못했어요. 다시 열어 주세요.';rows=[];}}
    finally{if(turn===request){setBusy(false);all.disabled=!rows.length;amount.focus()}}
  });
  save.addEventListener('click',async()=>{
    if(busy)return;
    update();if(save.disabled)return;
    const chosen=selected(),n=Number(amount.value),why=reason.value.trim();
    if(!w.confirm(`${chosen.map(s=>s.student_number+'번').join(', ')} 총 ${chosen.length}명에게서 각각 ${n}G를 회수할까요?\n총 ${chosen.length*n}G · 사유: ${why}`))return;
    setBusy(true);status('회수하는 중…');
    let success=false;
    try {
      const {data,error}=await w.db.rpc('teacher_recover_gold',{p_student_ids:chosen.map(s=>String(s.id)),p_gold:n,p_reason:why});
      if(error)throw error;
      if(Number(data)!==chosen.length)throw new Error('처리 결과를 확인하지 못했어요.');
      success=true;
      modal.classList.add('hidden');
      const init=$('initMsg');if(init){init.className='success';init.textContent=`${chosen.length}명에게서 각각 ${n}G, 총 ${chosen.length*n}G를 회수했어요.`;}
      // Refresh the real teacher dashboard and audit log; a refresh failure never retries the deduction.
      await Promise.allSettled([w.refresh?.(),loadActivity(d,w,1)]);
      open.focus();
    }catch(e){if(!success){setBusy(false);status((e?.message||'회수 결과를 확인하지 못했어요.')+' 다시 시도 전 학생 잔액과 기록을 확인해 주세요.',true)}}
    finally{if(success)setBusy(false)}
  });
}

function installTeacherAdmin(){const w=tcore(),d=w?.document;if(!w||!d||!w.db)return;ensureAdminStyle(d);installGoldRecovery(d,w);installRewardReason(d,w);enhanceSubmissionPreview(d);ensureAdminCards(d,w);if(!d.__adminObserver){d.__adminObserver=new MutationObserver(records=>{if(records.every(r=>r.target.nodeType===1&&r.target.closest('#adminRejectedList,#adminActivityCard')))return;enhanceSubmissionPreview(d);loadRejected(d,w)});d.__adminObserver.observe(d.body,{childList:true,subtree:true})}}
teacherAdminFrame.addEventListener('load',()=>setTimeout(installTeacherAdmin,700));setInterval(installTeacherAdmin,3500);
