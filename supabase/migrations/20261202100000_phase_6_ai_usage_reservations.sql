-- Phase 6: atomically reserve per-user daily request capacity and monthly spend.
-- Only aggregate counters are stored; prompts and generated task drafts are never persisted here.
create or replace function public.reserve_ai_usage(
  p_owner_id uuid,
  p_request_limit integer,
  p_monthly_limit numeric,
  p_reservation numeric
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := p_owner_id;
  v_monthly_total numeric;
begin
  if v_owner is null or p_request_limit < 1 or p_monthly_limit <= 0 or p_reservation <= 0 then
    return false;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_owner::text, 0));
  select coalesce(sum(reserved_cost + cost_estimate), 0) into v_monthly_total
    from public.ai_usage_daily
    where owner_id = v_owner and usage_date >= date_trunc('month', current_date)::date and usage_date <= current_date;
  if v_monthly_total + p_reservation > p_monthly_limit then
    return false;
  end if;
  insert into public.ai_usage_daily (owner_id, usage_date, request_count, reserved_cost)
    values (v_owner, current_date, 1, p_reservation)
    on conflict (owner_id, usage_date) do update
      set request_count = public.ai_usage_daily.request_count + 1,
          reserved_cost = public.ai_usage_daily.reserved_cost + excluded.reserved_cost
      where public.ai_usage_daily.request_count < p_request_limit;
  return found;
end;
$$;

create or replace function public.settle_ai_usage(
  p_owner_id uuid,
  p_reservation numeric,
  p_input_tokens bigint,
  p_output_tokens bigint,
  p_cost_estimate numeric,
  p_succeeded boolean
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := p_owner_id;
begin
  if v_owner is null or p_reservation < 0 or p_input_tokens < 0 or p_output_tokens < 0 or p_cost_estimate < 0 then
    raise exception 'Invalid AI usage settlement';
  end if;
  update public.ai_usage_daily
    set reserved_cost = greatest(0, reserved_cost - p_reservation),
        input_tokens = input_tokens + case when p_succeeded then p_input_tokens else 0 end,
        output_tokens = output_tokens + case when p_succeeded then p_output_tokens else 0 end,
        cost_estimate = cost_estimate + case when p_succeeded then p_cost_estimate else 0 end
    where owner_id = v_owner and usage_date = current_date;
  if not found then raise exception 'AI usage reservation missing'; end if;
end;
$$;

revoke all on function public.reserve_ai_usage(uuid, integer, numeric, numeric) from public, anon, authenticated;
revoke all on function public.settle_ai_usage(uuid, numeric, bigint, bigint, numeric, boolean) from public, anon, authenticated;
grant execute on function public.reserve_ai_usage(uuid, integer, numeric, numeric) to service_role;
grant execute on function public.settle_ai_usage(uuid, numeric, bigint, bigint, numeric, boolean) to service_role;

-- Authenticated users may inspect only their own aggregate row, but cannot reset or alter limits.
revoke insert, update, delete on public.ai_usage_daily from authenticated;
grant select on public.ai_usage_daily to authenticated;
