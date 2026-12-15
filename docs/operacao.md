# Operação

Guia para quem mantém o sistema no ar. Os comandos assumem o Docker Compose, executados na pasta do projeto.

## Primeiro acesso

1. Crie o administrador: `docker compose exec web python manage.py createsuperuser`.
2. Entre em <http://localhost> com esse usuário.
3. Cadastre as **academias** (menu Gestão > Academias) e os **treinadores** (Gestão > Treinadores).
4. Os alunos podem se cadastrar sozinhos pela tela de login, ou ser cadastrados por um treinador ou administrador. Um aluno que se cadastra sozinho nasce **sem treinador** e sem matrícula: o administrador cria a matrícula e define o treinador (por edição do aluno ou por uma solicitação de troca).

## Rotina

| Tarefa | Comando |
|---|---|
| Ver o estado dos serviços | `docker compose ps` |
| Acompanhar os logs da aplicação | `docker compose logs -f web` |
| Logs do Nginx | `docker compose logs -f nginx` |
| Reiniciar só a aplicação | `docker compose restart web` |
| Abrir um shell Django | `docker compose exec web python manage.py shell` |
| Rodar um comando de manutenção | `docker compose exec web python manage.py <comando>` |

## Atualizar para uma versão nova

```bash
git pull
docker compose up -d --build
```

O `web` reinicia, aplica as migrations novas e coleta os estáticos sozinho (via `entrypoint.sh`). Faça um backup do banco antes de atualizar.

## Backup e restauração

**Banco de dados** (PostgreSQL):

```bash
# backup
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > backup-$(date +%F).sql

# restauração (em um banco vazio)
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"' < backup-AAAA-MM-DD.sql
```

**Fotos enviadas** (volume `media_volume`, em `/app/media` no container `web`):

```bash
docker compose cp web:/app/media ./backup-media
```

Guarde os backups fora do servidor. Os volumes `postgres_data` e `media_volume` são a única cópia dos dados: `docker compose down -v` os apaga.

## Colocar em produção

Antes de expor o sistema na internet:

- [ ] `DEBUG=False` no `.env` (o `.env.example` já vem assim).
- [ ] `SECRET_KEY` própria e sigilosa (o `preparar-env.sh` já gera uma).
- [ ] `DB_PASSWORD` forte (também gerada pelo script).
- [ ] `ALLOWED_HOSTS` com o domínio ou IP real. Em uma instalação nova: `bash scripts/preparar-env.sh meusite.com.br`. Se o sistema já está em uso, edite só essa linha do `.env`: **não use `--forcar`**, porque ele gera uma `DB_PASSWORD` nova e o banco existente deixaria de aceitá-la.
- [ ] E-mail configurado (`EMAIL_HOST` etc.), senão a recuperação de senha não envia mensagens.
- [ ] HTTPS (veja abaixo).
- [ ] Backups agendados e testados.
- [ ] Firewall liberando apenas as portas 80/443 (e SSH). O banco não é exposto pelo Compose.

### HTTPS

O Nginx do projeto escuta só na porta 80 e o `settings.py` não lê `X-Forwarded-Proto`. Colocar um terminal HTTPS na frente (outro Nginx, Caddy, Traefik, um balanceador da nuvem) exige mudar o `settings.py`, que hoje não oferece essas opções por variável de ambiente:

```python
CSRF_TRUSTED_ORIGINS = ["https://meusite.com.br"]
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
```

Sem `CSRF_TRUSTED_ORIGINS`, os formulários tendem a falhar com erro 403 (verificação CSRF) quando o acesso é por HTTPS. O proxy HTTPS também precisa enviar o cabeçalho `X-Forwarded-Proto: https`. Estas linhas são uma orientação e **não foram testadas neste projeto**.

## Solução de problemas

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Nginx responde "502 Bad Gateway" logo após subir | O `web` ainda está iniciando (migrations e coleta de estáticos) | Aguarde e confira `docker compose logs web` |
| 502 que não passa | O `web` caiu ao iniciar | `docker compose logs web`: procure erros de banco (`DB_*` incorretos) ou de migration |
| `web` reinicia em loop com erro de autenticação no banco | `DB_PASSWORD` no `.env` diferente da senha com que o volume `postgres_data` foi criado | Restaure o valor antigo no `.env`; ou, **se puder perder os dados**, `docker compose down -v` e suba de novo |
| "Bad Request (400)" | Host fora de `ALLOWED_HOSTS` | Inclua o host (sem espaços) e `docker compose up -d` |
| Fotos não aparecem | `MEDIA_ROOT` foi alterado, ou o arquivo não está no volume | Remova `MEDIA_ROOT` do `.env`; confira `docker compose exec web ls /app/media` |
| Upload falha com "413 Request Entity Too Large" | Arquivo maior que 10 MB | Reduza a foto, ou aumente `client_max_body_size` em `nginx/nginx.conf` |
| Recuperação de senha "envia", mas nada chega | `EMAIL_HOST` não configurado: a mensagem foi só para o log | Configure o SMTP, ou leia o link em `docker compose logs web` |
| Usuário sem acesso a funções do seu tipo ("não possui perfil...") | Foi criado no admin do Django, sem o perfil de aluno ou treinador | Apague-o e recrie pela tela do sistema |
| Perdi a senha do administrador | — | `docker compose exec web python manage.py changepassword <usuario>` |
| Container `django_db` (ou outro) já existe | Outro projeto Docker usa os mesmos nomes de container | Pare/remova o outro projeto, ou renomeie os `container_name` no `docker-compose.yml` |
