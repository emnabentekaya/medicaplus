create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  titre text not null,
  message text not null,
  lu boolean not null default false,
  created_at timestamptz not null default now(),
  type text not null check (type in ('rendez_vous','analyse_reservee','compte_medecin_demande','compte_laboratoire_demande','avis_medical','resultats_analyse')),
  reference_id uuid
);
create index if not exists notifications_user_created_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select on public.notifications to authenticated;
grant update (lu) on public.notifications to authenticated;
drop policy if exists notifications_read_own on public.notifications;
create policy notifications_read_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists notifications_mark_own on public.notifications;
create policy notifications_mark_own on public.notifications for update to authenticated using (user_id = (select auth.uid()) and not lu) with check (user_id = (select auth.uid()) and lu);
drop policy if exists notifications_read_own_guard on public.notifications;
create policy notifications_read_own_guard on public.notifications as restrictive for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists notifications_mark_own_guard on public.notifications;
create policy notifications_mark_own_guard on public.notifications as restrictive for update to authenticated using (user_id = (select auth.uid()) and not lu) with check (user_id = (select auth.uid()) and lu);

create or replace function public.create_notification(p_user_id uuid, p_titre text, p_message text, p_type text, p_reference_id uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, titre, message, type, reference_id)
  select recipient.id, p_titre, p_message, p_type, p_reference_id
  from public.profiles as recipient
  where recipient.id = p_user_id and p_user_id is not null;
$$;
revoke all on function public.create_notification(uuid,text,text,text,uuid) from public, anon, authenticated;
alter function public.create_notification(uuid,text,text,text,uuid) owner to postgres;

create or replace function public.notify_new_appointment() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.statut = 'confirme' then
    perform public.create_notification((select p.id from public.profiles as p where p.id = new.medecin_id and p.role = 'medecin'), 'Nouveau rendez-vous', 'Un patient a réservé un rendez-vous dans votre agenda.', 'rendez_vous', new.id);
  end if;
  return new;
end; $$;
drop trigger if exists notifications_new_appointment on public.rendez_vous;
create trigger notifications_new_appointment after insert on public.rendez_vous for each row execute function public.notify_new_appointment();
revoke all on function public.notify_new_appointment() from public, anon, authenticated;
alter function public.notify_new_appointment() owner to postgres;

create or replace function public.notify_new_lab_booking() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.create_notification((select p.id from public.profiles as p where p.id = new.laboratoire_id and p.role = 'laboratoire'), 'Nouvelle réservation d’analyse', 'Un patient a réservé une analyse auprès de votre laboratoire.', 'analyse_reservee', new.id);
  return new;
end; $$;
drop trigger if exists notifications_new_lab_booking on public.rendez_vous_laboratoire;
create trigger notifications_new_lab_booking after insert on public.rendez_vous_laboratoire for each row execute function public.notify_new_lab_booking();
revoke all on function public.notify_new_lab_booking() from public, anon, authenticated;
alter function public.notify_new_lab_booking() owner to postgres;

create or replace function public.notify_professional_account_request() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_type text; v_titre text;
begin
  if (new.role is distinct from 'medecin' and new.role is distinct from 'laboratoire') or new.status is distinct from 'en_attente' then return new; end if;
  v_type := case when new.role = 'medecin' then 'compte_medecin_demande' else 'compte_laboratoire_demande' end;
  v_titre := case when new.role = 'medecin' then 'Demande de compte médecin' else 'Demande de compte laboratoire' end;
  perform public.create_notification(admin.id, v_titre, 'Un nouveau compte professionnel attend sa validation.', v_type, new.id) from public.profiles admin where admin.role = 'admin' and admin.status = 'actif';
  return new;
end; $$;
drop trigger if exists notifications_professional_request on public.profiles;
create trigger notifications_professional_request after insert on public.profiles for each row execute function public.notify_professional_account_request();
revoke all on function public.notify_professional_account_request() from public, anon, authenticated;
alter function public.notify_professional_account_request() owner to postgres;

create or replace function public.notify_analysis_publication() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.avis_medecin is not null and new.avis_medecin is distinct from old.avis_medecin and new.statut = 'resultats_disponibles' then
    perform public.create_notification((select p.id from public.profiles as p where p.id = new.patient_id and p.role = 'patient'), 'Avis médical disponible', 'Votre médecin a ajouté un avis à une analyse.', 'avis_medical', new.id);
  end if;
  if new.statut = 'resultats_disponibles'
    and new.resultat_path is not null
    and (old.statut is distinct from new.statut or old.resultat_path is distinct from new.resultat_path) then
    perform public.create_notification((select p.id from public.profiles as p where p.id = new.patient_id and p.role = 'patient'), 'Résultats d’analyse disponibles', 'Le laboratoire a publié vos résultats d’analyse.', 'resultats_analyse', new.id);
  end if;
  return new;
end; $$;
drop trigger if exists notifications_analysis_publication on public.rendez_vous_laboratoire;
create trigger notifications_analysis_publication after update of avis_medecin, statut on public.rendez_vous_laboratoire for each row execute function public.notify_analysis_publication();
revoke all on function public.notify_analysis_publication() from public, anon, authenticated;
alter function public.notify_analysis_publication() owner to postgres;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;
