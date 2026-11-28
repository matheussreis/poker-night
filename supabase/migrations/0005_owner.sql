-- The one editor. A user id isn't a secret. Fails if the user doesn't exist,
-- which catches a wrong id.
insert into public.owners (user_id) values ('0f34cceb-838e-4846-90fd-9005dcb6ca18')
on conflict do nothing;
