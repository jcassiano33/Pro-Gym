# Testes e verificação de instalação limpa

Há dois níveis de verificação, e o GitHub Actions executa os dois a cada alteração.

| Nível | O que garante | Como rodar |
|---|---|---|
| Testes automatizados (`progym/tests.py`) | As regras do sistema: validações, permissões, cadastros, trocas de treinador | `python manage.py test` |
| Instalação limpa | Que um clone novo instala e funciona (Docker e local) | `bash scripts/verificar-instalacao-limpa.sh` |

## Testes automatizados

```bash
python manage.py test                              # todos (72 testes)
python manage.py test progym.tests.CrudDietaTests  # uma classe
python manage.py test -v 2                         # lista cada teste
```

Sem `.env`, os testes usam SQLite em memória e não precisam de nada além das dependências de `requirements.txt`.

| Classe | Testes | O que cobre |
|---|---:|---|
| `ValidadoresPermissoesTests` | 3 | CPF, superusuário virando administrador e função `usuario_pode` |
| `AutenticacaoTests` | 12 | Login, cadastro, alterar e recuperar senha |
| `PermissoesAcessoTests` | 5 | Quem acessa cada tela (403 para os demais) |
| `CrudAlunoTests`, `CrudTreinadorTests` | 3 e 1 | Cadastro, edição e exclusão de alunos e treinadores |
| `CrudAcademiaExercicioTests` | 4 | Academias e exercícios |
| `CrudMatriculaTests` | 3 | Matrículas e suas validações |
| `CrudTreinoTests` | 8 | Treinos e exercícios do treino |
| `CrudAvaliacaoTests` | 3 | Avaliações físicas e cálculo do IMC |
| `CrudDietaTests` | 6 | Dietas e refeições |
| `PerfilTests` | 2 | "Meu perfil" |
| `AvaliarTreinadorTests` | 7 | Avaliação do treinador |
| `TrocaTreinadorTests` | 12 | Solicitação, cancelamento, aprovação e recusa de troca |
| `PainelNovasFuncionalidadesTests` | 3 | Painel inicial de cada perfil |

> **Histórico.** Esta suíte foi escrita nos commits de outubro de 2026 e acabou sobrescrita por um arquivo vazio no commit `6323047`. Foi restaurada a partir do commit `597ba91`, o último que a continha. Desde então o código de `models.py`, `forms.py`, `permissions.py` e `urls.py` não mudou, e as `views.py` só tiveram alterações de espaço em branco. Ao restaurá-la, **não foi possível executá-la no ambiente em que esta documentação foi escrita** (sem rede para instalar o Django). A primeira execução real é a do workflow abaixo. Se algum teste falhar, o log do workflow aponta qual.

## Workflow "Instalação limpa"

Arquivo: [`.github/workflows/instalacao-limpa.yml`](../.github/workflows/instalacao-limpa.yml). Roda em todo push na `main`, em pull requests, sob demanda e toda segunda-feira (para pegar quebras causadas por imagens e dependências externas).

**Job `docker`** executa `scripts/verificar-instalacao-limpa.sh`, que faz o caminho de [instalacao.md](instalacao.md) do zero:

1. gera o `.env` com `preparar-env.sh`;
2. constrói a imagem e sobe `db`, `web` e `nginx`;
3. espera o login responder 200;
4. confirma que o banco em uso é o PostgreSQL e que as migrations foram aplicadas;
5. confirma que os estáticos do app e do admin saem pelo Nginx;
6. confirma que `/` redireciona para o login;
7. cria um administrador, faz login (com CSRF e cookies, como um navegador) e abre o painel;
8. derruba e sobe os serviços sem apagar volumes;
9. confirma que o administrador continua existindo.

Em caso de falha, o script imprime o estado dos containers e as últimas linhas dos logs. Ao terminar, sempre derruba o ambiente e apaga os volumes. Por isso ele **se recusa a rodar se já existir um `.env`**: use um clone novo.

**Job `local`** cria um ambiente virtual, instala `requirements.txt` e roda, em ordem: `manage.py check`, `makemigrations --check --dry-run` (falha se algum modelo mudou sem migration), `migrate`, `collectstatic` e `test`.

## Como ler uma falha

| Falhou em... | Provavelmente |
|---|---|
| "Construindo a imagem" | Dependência do `requirements*.txt` inexistente ou incompatível com Python 3.14 |
| "banco em uso é 'sqlite'" | `DB_ENGINE` não está como `postgresql` no `.env.example` |
| "Conferindo arquivos estáticos" | `STATIC_ROOT` desalinhado dos volumes do Compose ou `collectstatic` falhou |
| "login do administrador respondeu ..." | Problema de CSRF, de `ALLOWED_HOSTS` ou de banco |
| `makemigrations --check` | Um modelo foi alterado sem gerar a migration |
| `test` | Veja a classe e o teste indicados no log |

## Sobre as versões das actions

O workflow usa `actions/checkout@v4`, `actions/setup-python@v5` e, no manual, `configure-pages@v5`, `upload-pages-artifact@v3` e `deploy-pages@v4`. Se o GitHub avisar que alguma versão está obsoleta, atualize o número. Um arquivo `.github/dependabot.yml` com o ecossistema `github-actions` automatiza isso.
