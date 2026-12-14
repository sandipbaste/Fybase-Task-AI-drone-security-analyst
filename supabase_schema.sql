create table if not exists frames (
  id bigserial primary key,
  frame_key varchar(120) unique not null,
  captured_at timestamptz not null,
  description text not null,
  drone_lat double precision,
  drone_lon double precision,
  altitude_m double precision,
  objects jsonb not null default '[]'::jsonb,
  event_type varchar(80) not null default 'observation',
  analysis text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ix_frames_captured_at on frames(captured_at);
create index if not exists ix_frames_event_time on frames(event_type, captured_at);

create table if not exists alerts (
  id bigserial primary key,
  frame_id bigint references frames(id),
  severity varchar(20) not null default 'medium',
  title varchar(180) not null,
  message text not null,
  status varchar(20) not null default 'open',
  created_at timestamptz not null default now()
);
create index if not exists ix_alerts_status on alerts(status);
