// Writes the database migration, with the six example pictures already on the shelf. Run once, before the first deploy.
import { mkdir, writeFile } from 'node:fs/promises';
import { repair } from './repair.js';
import { pack } from './shelf.js';
import { EXAMPLES } from './examples.js';

const quote = (text) => `'${text.replaceAll("'", "''")}'`;
const rows = Object.entries(EXAMPLES)
  .map(([name, strokes]) => `  (${quote(name)}, ${quote(JSON.stringify(pack(repair(strokes))))}::jsonb, true)`);

const sql = `-- The shared shelf. Anyone may add a picture and guess; a new picture shows only after it is approved.
create table public.pictures (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(title) between 1 and 40),
  picture    jsonb not null check (char_length(picture::text) <= 60000),
  approved   boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.pictures enable row level security;
create policy "pictures_read_approved" on public.pictures for select to anon using (approved);
create policy "pictures_add_unapproved" on public.pictures for insert to anon with check (not approved);
grant select (id, title, picture) on public.pictures to anon;
grant insert (title, picture) on public.pictures to anon;

create table public.guesses (
  id         bigint generated always as identity primary key,
  picture_id bigint not null references public.pictures (id) on delete cascade,
  correct    boolean not null,
  created_at timestamptz not null default now()
);
create index guesses_picture_idx on public.guesses (picture_id);
alter table public.guesses enable row level security;
-- A guess holds no name and nothing about who made it, so everyone may count them.
create policy "guesses_count" on public.guesses for select to anon using (true);
create policy "guesses_add" on public.guesses for insert to anon
  with check (exists (select 1 from public.pictures p where p.id = picture_id));
grant select (picture_id, correct) on public.guesses to anon;
grant insert (picture_id, correct) on public.guesses to anon;

insert into public.pictures (title, picture, approved) values
${rows.join(',\n')};
`;

await mkdir('migrations', { recursive: true });
await writeFile('migrations/20261229000000_shelf.sql', sql);
