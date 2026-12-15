# Perfis e permissões

O sistema tem três perfis, definidos pelo campo `tipo` do usuário: **administrador**, **treinador** e **aluno**. As permissões ficam em [`progym/permissions.py`](../progym/permissions.py), como nomes (`ver_alunos`, `gerenciar_treinos`...) agrupados por perfil. Superusuários têm todas as permissões.

## Matriz de permissões

A tabela abaixo foi gerada a partir do próprio `permissions.py`. Se o código mudar, atualize-a.

| Área | Permissão | Administrador | Treinador | Aluno |
|---|---|:-:|:-:|:-:|
| Alunos | `ver_alunos` | ✔ | ✔ | — |
|  | `gerenciar_alunos` | ✔ | ✔ | — |
|  | `excluir_alunos` | ✔ | — | — |
| Treinadores | `ver_treinadores` | ✔ | — | — |
|  | `gerenciar_treinadores` | ✔ | — | — |
| Academias | `ver_academias` | ✔ | ✔ | ✔ |
|  | `gerenciar_academias` | ✔ | — | — |
| Matrículas | `ver_matriculas` | ✔ | — | ✔ |
|  | `gerenciar_matriculas` | ✔ | — | — |
| Exercícios | `ver_exercicios` | ✔ | ✔ | ✔ |
|  | `gerenciar_exercicios` | ✔ | ✔ | — |
| Treinos | `ver_treinos` | ✔ | ✔ | ✔ |
|  | `gerenciar_treinos` | ✔ | ✔ | — |
| Avaliações físicas | `ver_avaliacoes` | ✔ | ✔ | ✔ |
|  | `gerenciar_avaliacoes` | ✔ | ✔ | — |
| Dietas | `ver_dietas` | ✔ | ✔ | ✔ |
|  | `gerenciar_dietas` | ✔ | ✔ | — |
| Avaliação do treinador | `avaliar_treinador` | — | — | ✔ |
|  | `ver_avaliacoes_treinador` | ✔ | ✔ | ✔ |
|  | `gerenciar_avaliacoes_treinador` | ✔ | — | — |
| Troca de treinador | `solicitar_troca` | — | — | ✔ |
|  | `ver_trocas` | ✔ | ✔ | ✔ |
|  | `responder_trocas` | ✔ | — | — |
Convenções: `ver_*` permite abrir a lista e os detalhes; `gerenciar_*` permite criar, editar e excluir; `excluir_alunos` é separada de `gerenciar_alunos` porque só o administrador apaga alunos. `avaliar_treinador` e `solicitar_troca` são ações do aluno: o administrador não as executa.

## Escopo dos dados

Ter a permissão não basta: cada tela também restringe **quais registros** o perfil enxerga.

| Cadastro | Administrador | Treinador | Aluno |
|---|---|---|---|
| Alunos | todos | todos (lista, cria e edita; não exclui) | não acessa |
| Treinadores | todos | não acessa | não acessa |
| Academias | todas | só leitura | só leitura |
| Matrículas | todas | não acessa | só as suas (leitura) |
| Exercícios | todos | todos (cria e edita) | só leitura |
| Treinos | todos | só os que ele criou | só os seus (leitura) |
| Dietas | todas | só as que ele criou | só as suas (leitura) |
| Avaliações físicas | todas | todas (cria e edita) | só as suas (leitura) |
| Avaliações de treinadores | todas (pode excluir) | só as recebidas por ele | só as que ele fez |
| Trocas de treinador | todas (responde) | só as que citam ele como treinador atual (leitura) | só as suas (cria e cancela) |

Observações:

- Um treinador comum cria treinos e dietas **sempre em seu nome**: o campo "treinador" não aparece para ele. O administrador escolhe o treinador.
- Quando um treinador cadastra um aluno, ele já vem como "treinador responsável".
- Ao aprovar uma troca, o administrador define o novo treinador, e o aluno passa a ser dele imediatamente.

## Como criar cada perfil

| Perfil | Como é criado |
|---|---|
| Administrador | `python manage.py createsuperuser` (ou, no admin do Django, um usuário com `tipo = administrador`) |
| Treinador | Um administrador, em **Treinadores > Novo(a) treinador** |
| Aluno | O próprio aluno, em **Cadastre-se** na tela de login, ou um administrador/treinador em **Alunos > Novo(a) aluno** |

Use sempre as telas do sistema para criar treinadores e alunos: elas criam o usuário e o perfil (CPF, telefone etc.) juntos. Um usuário criado só no admin do Django não tem perfil e fica sem acesso às funções do seu tipo.

## Como proteger uma tela nova

1. Se a ação for nova, inclua o nome em `PERMISSOES` e nos conjuntos de `PAPEIS` que podem usá-la.
2. Na view, defina `permissao = "nome"` (classes) ou use o decorador `@permissao_requerida("nome")` (funções).
3. Restrinja os dados no método `escopo()` da view.
4. No template, esconda botões e menus com `{% if user|can:'nome' %}`.
5. Escreva um teste em `progym/tests.py` para cada perfil (veja `PermissoesAcessoTests`).
