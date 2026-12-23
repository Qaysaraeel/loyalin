-- Deletes a draft. A sent campaign stays: it is part of the history and of the balance.
create or replace function public.delete_campaign(p_operator int, p_campaign int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.staff_name(p_operator, true);
  delete from public.campaigns where id = p_campaign and status = 'draft';
  if not found then perform private.fail('Draft ini sudah terkirim atau tidak ditemukan.'); end if;
end $$;
revoke execute on function public.delete_campaign(int, int) from public, anon;
grant execute on function public.delete_campaign(int, int) to authenticated;
