-- Erros do site (só código, lugar e tipo; nunca texto com dado de pessoa) e sinal de vida do worker.
create table erro_site (id bigint generated always as identity primary key, codigo text not null, onde text not null, tipo text not null, em timestamptz not null default now(), avisado boolean not null default false);
create index on erro_site (em);
create table pulso (id smallint primary key check (id=1), em timestamptz not null default now());
