-- Unique Roof 3D Viewer: initial schema. Applied to the Supabase project already; kept here for reproducibility.
create extension if not exists pgcrypto;

create table public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  role text not null check (role in ('ADMIN','DESIGNER')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE','DISABLED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  project_name text not null,
  location text,
  description text,
  client_contact text,
  slug text not null unique check (slug ~ '^[a-z0-9-]{8,80}$'),
  designer_id uuid not null references public.users(id) on delete restrict,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','INACTIVE')),
  access_type text not null default 'PUBLIC' check (access_type in ('PUBLIC','PASSWORD')),
  password_hash text,
  current_file_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint password_required_when_protected check (access_type = 'PUBLIC' or password_hash is not null)
);
create index projects_designer_idx on public.projects(designer_id);
create index projects_status_idx on public.projects(status) where deleted_at is null;

create table public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  storage_key text not null unique,
  original_filename text not null,
  file_size bigint not null check (file_size > 0),
  mime_type text not null,
  sha256 text not null,
  uploaded_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create index project_files_project_idx on public.project_files(project_id);

create table public.project_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  file_id uuid not null references public.project_files(id) on delete restrict,
  version_number int not null check (version_number > 0),
  created_at timestamptz not null default now(),
  unique (project_id, version_number)
);

alter table public.projects add constraint projects_current_file_fk
  foreign key (current_file_id) references public.project_files(id) on delete set null;

create table public.audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.users(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_project_idx on public.audit_logs(project_id, created_at desc);

create table public.login_attempts (
  id bigint generated always as identity primary key,
  email text not null,
  ip text,
  success boolean not null,
  created_at timestamptz not null default now()
);
create index login_attempts_email_idx on public.login_attempts(email, created_at desc);

-- All access goes through the server with the service role; deny direct client access.
alter table public.users enable row level security;
alter table public.projects enable row level security;
alter table public.project_files enable row level security;
alter table public.project_versions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.login_attempts enable row level security;
