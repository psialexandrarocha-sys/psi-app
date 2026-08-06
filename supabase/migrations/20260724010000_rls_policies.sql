-- Policies mínimas para o app funcionar com qualquer usuária autenticada
-- (psicóloga ou assistente). A restrição fina de "notes" só para
-- role = 'psicologa' fica para uma migration futura (precisa de view ou
-- checagem por coluna, não é resolvido só com RLS de linha).

create policy "profiles: ver o próprio perfil"
  on profiles for select
  to authenticated
  using (id = auth.uid());

create policy "profiles: criar o próprio perfil"
  on profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "patients: acesso total para autenticadas"
  on patients for all
  to authenticated
  using (true)
  with check (true);

create policy "guardians: acesso total para autenticadas"
  on guardians for all
  to authenticated
  using (true)
  with check (true);

create policy "appointments: acesso total para autenticadas"
  on appointments for all
  to authenticated
  using (true)
  with check (true);

create policy "transactions: acesso total para autenticadas"
  on transactions for all
  to authenticated
  using (true)
  with check (true);

create policy "kanban_cards: acesso total para autenticadas"
  on kanban_cards for all
  to authenticated
  using (true)
  with check (true);

create policy "audit_log: ler para autenticadas"
  on audit_log for select
  to authenticated
  using (true);

create policy "audit_log: inserir para autenticadas"
  on audit_log for insert
  to authenticated
  with check (true);
