# Projeto Integrador - 2026
## Pro-Gym
A Pro Gym é um sistema voltado para a administração de academias, com o objetivo de facilitar a interação entre academia e aluno. Projeto Integrador 2026.

Integrantes: Ayhan Everton, Gustavo Ivo e José Cassiano.

Orientador: Ari Barreto.

# Pro Gym

[![Instalação limpa](https://github.com/jcassiano33/Pro-Gym/actions/workflows/instalacao-limpa.yml/badge.svg)](https://github.com/jcassiano33/Pro-Gym/actions/workflows/instalacao-limpa.yml)

Sistema web para administrar academias e aproximar alunos e treinadores. Projeto Integrador 2026.

Cada pessoa entra com um de três perfis e vê só o que lhe cabe:

| Perfil | O que faz no sistema |
|---|---|
| **Aluno** | Consulta seus treinos, sua dieta, suas avaliações físicas e sua matrícula; avalia o treinador e pode pedir a troca dele. |
| **Treinador** | Cadastra alunos, monta treinos e dietas, registra avaliações físicas e cadastra exercícios. |
| **Administrador** | Gerencia treinadores, alunos, academias e matrículas; responde aos pedidos de troca de treinador. |

**Manual do usuário:** <https://jcassiano33.github.io/Pro-Gym/>

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Aplicação | Python 3.14, Django 6.1 (app `progym`) |
| Banco de dados | PostgreSQL 18 (Docker) ou SQLite (desenvolvimento local) |
| Servidor | Gunicorn atrás do Nginx |
| Interface | Templates Django e Bootstrap 5 (tema escuro) |
| Implantação | Docker Compose: `db`, `web` e `nginx` |

## Início rápido com Docker

Requisitos: Docker com Compose v2 e a porta 80 livre. No Windows, rode os comandos no Git Bash ou no WSL.

```bash
git clone https://github.com/jcassiano33/Pro-Gym.git
cd Pro-Gym
bash scripts/preparar-env.sh                              # cria o .env com segredos aleatórios
docker compose up -d --build                              # sobe banco, aplicação e Nginx
docker compose exec web python manage.py createsuperuser  # cria o primeiro administrador
```

Abra <http://localhost> e entre com o usuário que acabou de criar. A primeira subida leva alguns minutos, porque a imagem é construída do zero.

## Desenvolvimento local, sem Docker

```bash
python -m venv .venv
source .venv/bin/activate          # Windows (PowerShell): .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Não crie `.env` para este modo: sem ele o sistema usa SQLite e roda com `DEBUG` ligado. Acesse <http://127.0.0.1:8000>.

## Testes

```bash
python manage.py test
```

A cada alteração, o GitHub Actions repete uma instalação do zero (Docker e local) e roda os testes. Veja [docs/testes.md](docs/testes.md).

## Documentação

| Documento | Para quê |
|---|---|
| [docs/instalacao.md](docs/instalacao.md) | Instalação passo a passo, verificação e problemas comuns |
| [docs/configuracao.md](docs/configuracao.md) | Todas as variáveis de ambiente |
| [docs/arquitetura.md](docs/arquitetura.md) | Como o sistema é organizado por dentro |
| [docs/diagramas/modelo-de-dados.md](docs/diagramas/modelo-de-dados.md) | Diagrama do banco de dados |
| [docs/permissoes.md](docs/permissoes.md) | Quem pode fazer o quê |
| [docs/operacao.md](docs/operacao.md) | Backup, atualização, produção e solução de problemas |
| [docs/testes.md](docs/testes.md) | Testes automatizados e verificação de instalação limpa |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Como contribuir |

## Estrutura do repositório

```text
config/            configurações do Django (settings, urls, wsgi)
progym/            aplicação: models, views, forms, permissões, templates, estáticos
nginx/             configuração do Nginx
scripts/           preparar-env.sh, verificar-instalacao-limpa.sh, verificar-manual.py
docs/              documentação técnica e manual do usuário
.github/           workflows, modelos de issue
Dockerfile · docker-compose.yml · entrypoint.sh
```

## Licença

[MIT](LICENSE), © 2026 José Cassiano.