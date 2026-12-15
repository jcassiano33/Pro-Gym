# Configuração

Toda a configuração é feita por **variáveis de ambiente**, lidas em `config/settings.py`. No Docker elas vêm do arquivo `.env` (que o `docker-compose.yml` entrega ao serviço `web`). No modo local, você pode definir variáveis no terminal ou criar um `.env`. Variáveis já definidas no ambiente têm prioridade sobre o `.env`.

O modelo comentado está em [`.env.example`](../.env.example). O jeito mais simples de começar é `bash scripts/preparar-env.sh`.

## Aplicação

| Variável | Padrão | Descrição |
|---|---|---|
| `DEBUG` | `True` | **Só é verdadeiro se o valor for exatamente `True`.** `true`, `1` ou `yes` desligam o modo debug. O `.env.example` usa `False`. |
| `SECRET_KEY` | `django-insecure-chave-local` | Chave secreta do Django. Em produção, use uma chave própria e sigilosa. Gere com `python -c "import secrets; print(secrets.token_urlsafe(50))"`. Evite `$` na chave: o Docker Compose interpreta esse caractere. |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1` | Hosts aceitos, separados por vírgula e **sem espaços** (`a.com, b.com` não funciona). Acessar por um endereço fora da lista resulta em "Bad Request (400)". |

## Banco de dados

| Variável | Padrão | Descrição |
|---|---|---|
| `DB_ENGINE` | vazio | `postgresql` usa PostgreSQL. **Qualquer outro valor, ou ausência, usa SQLite** (inclusive `mysql`, que não é suportado). |
| `DB_NAME` | — | Nome do banco (PostgreSQL). |
| `DB_USER` | — | Usuário do banco (PostgreSQL). |
| `DB_PASSWORD` | — | Senha do banco (PostgreSQL). |

No Docker, `DB_NAME`, `DB_USER` e `DB_PASSWORD` valem para os dois lados: o serviço `db` cria o banco com esses valores e o serviço `web` conecta com eles.

O host e a porta do PostgreSQL estão fixos no código: **`db`** e **`5432`** (o nome do serviço no Compose). Por isso o modo PostgreSQL só funciona dentro do Docker Compose. Para usar um PostgreSQL externo, seria preciso alterar `config/settings.py`.

## Arquivos estáticos e de mídia

| Variável | Padrão | Descrição |
|---|---|---|
| `STATIC_ROOT` | `<projeto>/staticfiles` | Onde o `collectstatic` grava os arquivos estáticos. |
| `MEDIA_ROOT` | `<projeto>/media` | Onde ficam as fotos enviadas. |

**No Docker, não defina estas variáveis.** Os padrões (`/app/staticfiles` e `/app/media`) são os caminhos montados como volumes e lidos pelo Nginx. Qualquer outro caminho faz o Nginx deixar de encontrar os arquivos.

Com `DEBUG` ligado, o Django serve as fotos em `/media/`. Com `DEBUG` desligado, quem serve é o Nginx. O Nginx aceita uploads de até 10 MB (`client_max_body_size`).

## E-mail (recuperação de senha)

Sem `EMAIL_HOST`, o sistema não envia e-mails: o conteúdo é impresso no log (`docker compose logs web`, ou o terminal no modo local). Com `EMAIL_HOST`, usa SMTP.

| Variável | Padrão | Descrição |
|---|---|---|
| `EMAIL_HOST` | vazio | Servidor SMTP. Define se o envio real está ligado. |
| `EMAIL_PORT` | `587` | Porta do SMTP. |
| `EMAIL_HOST_USER` | vazio | Usuário do SMTP. |
| `EMAIL_HOST_PASSWORD` | vazio | Senha do SMTP. |
| `EMAIL_USE_TLS` | `True` | Aceita `1`, `true`, `yes`, `sim`, `on` (sem diferenciar maiúsculas). |
| `EMAIL_USE_SSL` | `False` | Mesmos valores aceitos de `EMAIL_USE_TLS`. |
| `DEFAULT_FROM_EMAIL` | `Pro Gym <nao-responda@progym.local>` | Remetente. |

## Valores fixos no código

| Item | Valor |
|---|---|
| Idioma | `pt-br` |
| Fuso horário | `America/Recife` |
| Modelo de usuário | `progym.User` |
| Página de login | `/accounts/login/` |
| Validação de senha | validadores padrão do Django (tamanho mínimo, senha comum, só números, semelhança com os dados do usuário) |
