# Instalação

Há dois caminhos. Use o Docker para rodar o sistema completo (é o que vai para produção) e o modo local para desenvolver.

| | Docker | Local |
|---|---|---|
| Banco | PostgreSQL 18 | SQLite (`db.sqlite3`) |
| Servidor | Gunicorn + Nginx | `runserver` |
| `DEBUG` | desligado | ligado |
| Quando usar | testar, implantar | programar |

## Docker

### Requisitos

- Docker Engine com **Compose v2** (o comando `docker compose`, sem hífen).
- Porta **80** livre na máquina.
- Acesso à internet na primeira subida (baixa as imagens e as dependências).
- Windows: use o Git Bash ou o WSL para rodar os scripts `.sh`.

### Passo a passo

```bash
git clone https://github.com/jcassiano33/Pro-Gym.git
cd Pro-Gym
bash scripts/preparar-env.sh
docker compose up -d --build
docker compose exec web python manage.py createsuperuser
```

1. `preparar-env.sh` copia `.env.example` para `.env` e gera `SECRET_KEY` e `DB_PASSWORD` aleatórios. Para acessar por outro endereço, passe os hosts: `bash scripts/preparar-env.sh meusite.com.br,203.0.113.10`. Se preferir, copie o arquivo e edite à mão (veja [configuracao.md](configuracao.md)).
2. `docker compose up -d --build` constrói a imagem e sobe três serviços: `db` (PostgreSQL), `web` (Django com Gunicorn) e `nginx`. Ao iniciar, o `web` aplica as migrations e coleta os arquivos estáticos sozinho.
3. `createsuperuser` cria o primeiro administrador. Ele entra no sistema com o perfil **Administrador**.

### Como saber que deu certo

```bash
docker compose ps                        # os 3 serviços devem estar "running" (db "healthy")
curl -I http://localhost/accounts/login/ # deve responder HTTP/1.1 200 OK
```

Abra <http://localhost>. A tela de login deve aparecer com a identidade visual do Pro Gym. O painel de administração do Django fica em <http://localhost/admin/>.

### Parar, reiniciar e limpar

```bash
docker compose down        # para e remove os containers; os dados continuam nos volumes
docker compose up -d       # sobe de novo, com os mesmos dados
docker compose down -v     # CUIDADO: remove também os volumes, apagando banco e fotos
```

## Desenvolvimento local, sem Docker

### Requisitos

- Python 3.14 (a versão usada pela imagem Docker e pelo CI).
- Git.

### Passo a passo

```bash
git clone https://github.com/jcassiano33/Pro-Gym.git
cd Pro-Gym
python -m venv .venv
source .venv/bin/activate        # Windows (PowerShell): .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Acesse <http://127.0.0.1:8000>. Os dados ficam no arquivo `db.sqlite3` (ignorado pelo Git).

> **Não crie `.env` neste modo**, a menos que saiba o que está fazendo. O `.env.example` é voltado ao Docker: ele desliga o `DEBUG` (o `runserver` deixa de servir os estáticos) e aponta o banco para o container `db`, que não existe fora do Docker.

Dependências de produção (`gunicorn`, `psycopg`) ficam em `requirements-prod.txt` e só são necessárias na imagem Docker.

### Observações sobre o desenvolvimento local

- As fotos enviadas vão para a pasta `media/`, também ignorada pelo Git.
- Os e-mails de recuperação de senha aparecem no terminal onde o `runserver` está rodando.
- Os ícones e a fonte da interface vêm de CDNs (jsDelivr e Google Fonts). Sem internet o sistema funciona, mas sem ícones nem a fonte Work Sans.

## Verificação automática de uma instalação limpa

O script [`scripts/verificar-instalacao-limpa.sh`](../scripts/verificar-instalacao-limpa.sh) executa o caminho Docker acima do zero e confere, em 9 passos, que:

1. o `.env` é gerado a partir do `.env.example`;
2. a imagem é construída e os serviços sobem;
3. a tela de login responde 200;
4. o banco em uso é de fato o PostgreSQL e as migrations do app estão aplicadas;
5. os arquivos estáticos do Pro Gym e do admin são servidos pelo Nginx;
6. a raiz `/` redireciona para o login;
7. um administrador é criado e consegue entrar e abrir o painel;
8. os serviços reiniciam sem perder dados;
9. o administrador continua existindo depois do reinício.

O GitHub Actions roda esse script a cada alteração (veja [testes.md](testes.md)). Para rodar na sua máquina, use um clone novo, sem `.env`, porque o script derruba o ambiente e **apaga os volumes** ao terminar:

```bash
bash scripts/verificar-instalacao-limpa.sh
```

## Problemas comuns

| Sintoma | Causa provável | Como resolver |
|---|---|---|
| `env file .env not found` ao subir | O `.env` não existe | `bash scripts/preparar-env.sh` |
| `port is already allocated` ou nginx não sobe | A porta 80 está ocupada | Pare o outro serviço que usa a porta 80 ou altere o mapeamento de portas do serviço `nginx` no `docker-compose.yml` |
| Página "Bad Request (400)" | O endereço acessado não está em `ALLOWED_HOSTS` | Inclua o host no `.env` (sem espaços) e rode `docker compose up -d` |
| Telas sem CSS | `STATIC_ROOT` foi definido no `.env` com outro caminho | Apague a variável do `.env`: o padrão já é o caminho compartilhado com o Nginx |
| Dados somem ao recriar os containers | `DB_ENGINE` não é `postgresql`, então o sistema usa SQLite dentro do container | Defina `DB_ENGINE=postgresql` no `.env` |
| `exec /entrypoint.sh: no such file or directory` | O `entrypoint.sh` está com finais de linha CRLF (clone no Windows sem `.gitattributes`) | Atualize o repositório (o `.gitattributes` corrige) e rode `git add --renormalize .`, depois reconstrua: `docker compose up -d --build` |
| Erro 403 ao enviar formulários atrás de HTTPS | O sistema ainda não está configurado para HTTPS | Veja [operacao.md](operacao.md#https) |

Mais casos em [operacao.md](operacao.md#solução-de-problemas).
