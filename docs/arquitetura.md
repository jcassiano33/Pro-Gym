# Arquitetura

## Visão geral

O Pro Gym é uma aplicação Django monolítica, com páginas renderizadas no servidor (sem API separada e sem front-end em framework JavaScript). Em produção roda em três containers.

```mermaid
flowchart LR
    U[Navegador] -->|HTTP :80| N[nginx]
    N -->|/static/ e /media/| V[(volumes<br/>static_volume e media_volume)]
    N -->|demais rotas| W[web<br/>Gunicorn + Django]
    W -->|grava estáticos e fotos| V
    W -->|PostgreSQL :5432| D[(db<br/>postgres_data)]
```

| Serviço | Imagem | Função |
|---|---|---|
| `nginx` | `nginx:alpine` | Único serviço exposto (porta 80). Serve `/static/` e `/media/` direto dos volumes e repassa o resto para o `web`. Aceita uploads de até 10 MB. |
| `web` | construída pelo `Dockerfile` (`python:3.14-slim`) | Gunicorn com 3 workers na porta 8000 (interna). Não é acessível de fora. |
| `db` | `postgres:18` | Banco de dados. Só é acessível pela rede interna do Compose; os dados ficam no volume `postgres_data`. |

### Inicialização do `web`

O `entrypoint.sh` executa, nesta ordem: `migrate`, `collectstatic` e `gunicorn`. O Compose só inicia o `web` depois que o `db` passa no *healthcheck* (`pg_isready`). Por isso uma atualização do código (`docker compose up -d --build`) já aplica as migrations novas.

## Fluxo de uma requisição

1. O navegador chama `http://servidor/treinos/`.
2. O caminho não começa com `/static/` nem `/media/`, então o Nginx repassa a requisição ao Gunicorn, acrescentando `Host`, `X-Real-IP`, `X-Forwarded-For` e `X-Forwarded-Proto`.
3. O Django resolve a URL (`config/urls.py` → `progym/urls.py`) e chama a view.
4. A view confere login e permissão (`progym/permissions.py`), consulta o banco **já restringindo os dados ao que aquele perfil pode ver** e renderiza um template.
5. Os arquivos estáticos (CSS, JS, Bootstrap) e as fotos voltam diretamente do Nginx.

## Organização do código

```text
config/
  settings.py        configuração por variáveis de ambiente
  urls.py            /admin/ e inclui progym.urls (serve /media/ só com DEBUG ligado)
progym/
  models.py          User (com campo "tipo"), perfis, treinos, dietas, avaliações, trocas
  permissions.py     papéis e permissões nomeadas; função usuario_pode()
  views.py           views genéricas (CRUD) e telas especiais
  forms.py           formulários com validação (CPF, telefone, senha, nomes)
  validators.py      validadores reutilizáveis
  urls.py            rotas (helper crud() gera as 5 rotas padrão de cada cadastro)
  admin.py           registro dos modelos no admin do Django
  templatetags/      filtro `can`, `valor`, `campo` e a tag `rota`
  templates/         base.html, crud/ (telas genéricas), registration/ (login, senha)
  static/progym/     css, js (máscaras de CPF e telefone) e Bootstrap local
  migrations/        0001_initial e 0002 (dieta, refeição, avaliação de treinador, troca)
  tests.py           72 testes
```

### Usuários e perfis

O modelo `User` estende `AbstractUser` com o campo `tipo` (`administrador`, `treinador` ou `aluno`; padrão `aluno`). Quem é superusuário recebe `tipo = administrador` automaticamente ao salvar. Os dados pessoais (CPF, nascimento, telefone, endereço, foto, bio) ficam em `Aluno` e `Treinador`, ligados ao `User` por uma relação um-para-um.

> Um `User` com `tipo = treinador` ou `aluno` **só funciona de verdade se tiver o perfil correspondente** (`Treinador` ou `Aluno`). Sem ele, o painel avisa "Seu usuário não possui um perfil de treinador completo" e não há como criar treinos ou dietas. Por isso treinadores e alunos devem ser criados pelas telas do sistema (que criam usuário e perfil juntos), e não direto no admin do Django.

### Padrão de CRUD

Quase todos os cadastros (alunos, treinadores, academias, matrículas, exercícios, treinos, avaliações físicas, dietas) usam a mesma estrutura em `views.py`:

| Classe base | Papel |
|---|---|
| `CrudMixin` / `PermissaoMixin` | Exige login e a permissão da view; entrega ao template os dados de cada cadastro (nomes, botões permitidos) |
| `ListaBase` | Lista paginada (10 por página) com busca (`?q=`) |
| `DetalheBase` | Tela de detalhes organizada em seções |
| `CriarBase` / `EditarBase` | Formulários com mensagem de sucesso |
| `ExcluirBase` | Confirmação de exclusão com aviso do que será apagado junto |

Cada cadastro define apenas o que muda: modelo, formulário, colunas da lista, campos de busca e a permissão. O método `escopo()` restringe o queryset ao que o usuário pode ver. Para criar um cadastro novo, copie o padrão de um existente e use `crud()` em `urls.py` para gerar as cinco rotas (`_list`, `_create`, `_detail`, `_update`, `_delete`). Os templates em `templates/progym/crud/` servem a todos.

### Controle de acesso

Há duas camadas, ambas baseadas em [`permissions.py`](../progym/permissions.py):

1. **Permissão da tela**: cada view declara a permissão exigida; sem ela, o usuário recebe a página "Acesso negado" (403).
2. **Escopo dos dados**: mesmo com permissão, cada perfil só enxerga seus registros (por exemplo, o aluno só vê os próprios treinos e dietas; o treinador, só os treinos e dietas que ele criou).

Os templates usam o filtro `can` (`{% if user|can:'ver_alunos' %}`) para mostrar ou esconder menus e botões. Esconder um botão não substitui a checagem na view. Veja [permissoes.md](permissoes.md).

## Rotas principais

| Rota | Tela |
|---|---|
| `/` | Painel inicial (muda conforme o perfil) |
| `/accounts/login/`, `/accounts/logout/` (POST), `/accounts/cadastro/` | Entrar, sair e auto-cadastro de aluno |
| `/accounts/senha/alterar/` | Alterar a própria senha |
| `/accounts/password_reset/` | Recuperar senha por e-mail |
| `/perfil/` | Meu perfil |
| `/alunos/`, `/treinadores/`, `/academias/`, `/matriculas/`, `/exercicios/`, `/treinos/`, `/avaliacoes/`, `/dietas/` | Cadastros (`novo/`, `<id>/`, `<id>/editar/`, `<id>/excluir/`) |
| `/treinos/<id>/exercicios/novo/` | Adicionar exercício a um treino |
| `/dietas/<id>/refeicoes/nova/` | Adicionar refeição a uma dieta |
| `/meu-treinador/`, `/meu-treinador/avaliar/` | Área do aluno sobre seu treinador |
| `/avaliacoes-treinadores/` | Avaliações recebidas por treinadores |
| `/trocas/`, `/trocas/nova/`, `/trocas/<id>/` | Solicitações de troca de treinador |
| `/admin/` | Administração do Django (apenas administradores) |

## Interface

As páginas usam Bootstrap 5 (arquivos em `progym/static/progym/vendor/`) com tema escuro e o CSS próprio `styles.css`. Duas coisas vêm da internet: os ícones (Bootstrap Icons, via jsDelivr) e a fonte Work Sans (Google Fonts). Sem internet, o sistema funciona, mas sem ícones nem a fonte.

## Limitações conhecidas

- **HTTPS não está configurado.** O Nginx escuta só na porta 80 e o Django não lê `X-Forwarded-Proto`. Veja [operacao.md](operacao.md#https).
- **PostgreSQL só dentro do Docker Compose**: host `db` e porta `5432` são fixos em `settings.py`.
- **O `web` roda como root** dentro do container (a imagem não cria um usuário sem privilégios).
- Os ícones e a fonte dependem de CDNs externas.
- O superusuário também enxerga o menu "Meu treinador" (que só faz sentido para alunos), porque `usuario_pode` libera tudo para superusuários. A tela apenas informa que ele não tem dados de aluno.
