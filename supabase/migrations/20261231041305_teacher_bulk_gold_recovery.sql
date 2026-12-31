-- Atomic, teacher-authorized bulk gold recovery. Does not alter XP.
create schema if not exists rpg_teacher_ops;
revoke all on schema rpg_teacher_ops from public;
grant usage on schema rpg_teacher_ops to authenticated;

create or replace function rpg_teacher_ops.recover_gold(p_student_ids bigint[], p_gold integer, p_reason text)
returns integer
language plpgsql security definer
set search_path = ''
as $function$
declare
  v_teacher uuid := auth.uid();
  v_reason text := pg_catalog.btrim(coalesce(p_reason,''));
  v_count integer := 0;
  v_student record;
begin
  if v_teacher is null then raise exception '교사 로그인이 필요해요.'; end if;
  if p_gold is null or p_gold <= 0 then raise exception '회수할 골드는 1 이상이어야 합니다.'; end if;
  if pg_catalog.char_length(v_reason) not between 1 and 120 then raise exception '회수 사유를 1~120자로 입력해 주세요.'; end if;
  if p_student_ids is null or pg_catalog.cardinality(p_student_ids) not between 1 and 99
      or pg_catalog.array_position(p_student_ids,null::bigint) is not null
      or (select count(distinct x) from pg_catalog.unnest(p_student_ids) as u(x)) <> pg_catalog.cardinality(p_student_ids)
  then raise exception '학생을 올바르게 선택해 주세요.'; end if;

  -- Lock each selected student's current balance, in consistent order.
  for v_student in select s.id,s.student_number,s.gold from public.students s
                   where s.teacher_id=v_teacher and s.id=any(p_student_ids)
                   order by s.id for update
  loop
    v_count := v_count + 1;
    if v_student.gold < p_gold then
      raise exception '%번 학생의 골드가 부족해요. (현재 %G)',v_student.student_number,v_student.gold;
    end if;
  end loop;
  if v_count <> pg_catalog.cardinality(p_student_ids) then raise exception '선택한 학생에 대한 권한이 없습니다.'; end if;

  update public.students s set gold=s.gold-p_gold where s.teacher_id=v_teacher and s.id=any(p_student_ids);
  insert into public.teacher_activity_events(teacher_id,student_id,event_type,title,detail,xp_delta,gold_delta)
  select v_teacher,s.id,'manual_gold_recovery','골드 회수',v_reason,0,-p_gold
    from public.students s where s.teacher_id=v_teacher and s.id=any(p_student_ids);
  return v_count;
end;
$function$;

revoke all on function rpg_teacher_ops.recover_gold(bigint[],integer,text) from public,anon;
grant execute on function rpg_teacher_ops.recover_gold(bigint[],integer,text) to authenticated;

create or replace function public.teacher_recover_gold(p_student_ids bigint[], p_gold integer, p_reason text)
returns integer language sql security invoker set search_path = ''
as $function$
  select rpg_teacher_ops.recover_gold(p_student_ids,p_gold,p_reason);
$function$;
revoke all on function public.teacher_recover_gold(bigint[],integer,text) from public,anon;
grant execute on function public.teacher_recover_gold(bigint[],integer,text) to authenticated;
