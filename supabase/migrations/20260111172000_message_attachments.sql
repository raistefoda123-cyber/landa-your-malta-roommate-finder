-- Message attachments storage + access control
insert into storage.buckets (id, name, public)
values ('message_attachments', 'message_attachments', false)
on conflict (id) do nothing;

create table if not exists public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  owner_id uuid not null references auth.users(id),
  path text not null,
  mime_type text not null,
  size int not null,
  width int,
  height int,
  created_at timestamptz not null default now()
);

create index if not exists message_attachments_conversation_created_at_idx
  on public.message_attachments (conversation_id, created_at);

create index if not exists message_attachments_message_id_idx
  on public.message_attachments (message_id);

alter table public.message_attachments enable row level security;

create policy "message_attachments_select_participants"
  on public.message_attachments
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = message_attachments.conversation_id
        and (c.participant_1 = auth.uid() or c.participant_2 = auth.uid())
    )
  );

create policy "message_attachments_insert_participants"
  on public.message_attachments
  for insert
  to authenticated
  with check (
    auth.uid() = owner_id
    and exists (
      select 1
      from public.conversations c
      where c.id = message_attachments.conversation_id
        and (c.participant_1 = auth.uid() or c.participant_2 = auth.uid())
    )
  );

create policy "message_attachments_delete_owner"
  on public.message_attachments
  for delete
  to authenticated
  using (auth.uid() = owner_id);

create policy "message_attachments_storage_select_participants"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'message_attachments'
    and exists (
      select 1
      from public.message_attachments ma
      join public.conversations c on c.id = ma.conversation_id
      where ma.path = storage.objects.name
        and (c.participant_1 = auth.uid() or c.participant_2 = auth.uid())
    )
  );

create policy "message_attachments_storage_insert_owner"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'message_attachments'
    and owner = auth.uid()
  );

create policy "message_attachments_storage_delete_owner"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'message_attachments'
    and owner = auth.uid()
  );
