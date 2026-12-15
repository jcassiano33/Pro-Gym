# Modelo de dados

Gerado a partir de [`progym/models.py`](../../progym/models.py). Os nomes das tabelas no banco seguem o padrão do Django (`progym_aluno`, `progym_treino` etc.). O diagrama mostra os campos principais; as listas completas, com validações, estão no código.

```mermaid
erDiagram
    USER ||--o| ALUNO : "perfil"
    USER ||--o| TREINADOR : "perfil"
    TREINADOR |o--o{ ALUNO : "responsavel"
    ACADEMIA ||--o{ MATRICULA : "tem"
    ALUNO ||--o{ MATRICULA : "possui"
    ALUNO ||--o{ TREINO : "recebe"
    TREINADOR ||--o{ TREINO : "cria"
    TREINO ||--o{ REGISTRO_TREINO : "contem"
    EXERCICIO ||--o{ REGISTRO_TREINO : "usado em"
    ALUNO ||--o{ AVALIACAO_FISICA : "realiza"
    ALUNO ||--o{ DIETA : "recebe"
    TREINADOR ||--o{ DIETA : "cria"
    DIETA ||--o{ REFEICAO : "contem"
    ALUNO ||--o{ AVALIACAO_TREINADOR : "faz"
    TREINADOR ||--o{ AVALIACAO_TREINADOR : "recebe"
    ALUNO ||--o{ SOLICITACAO_TROCA : "pede"
    TREINADOR |o--o{ SOLICITACAO_TROCA : "treinador atual"
    TREINADOR |o--o{ SOLICITACAO_TROCA : "treinador desejado"
    USER |o--o{ SOLICITACAO_TROCA : "respondida por"

    USER {
        int id PK
        string username UK
        string first_name
        string last_name
        string email
        string tipo "administrador, treinador ou aluno"
    }
    ALUNO {
        int id PK
        int user_id FK
        int treinador_id FK "opcional"
        string cpf UK
        date data_nasc
        string telefone
        string endereco
        string foto
        string bio
    }
    TREINADOR {
        int id PK
        int user_id FK
        string cpf UK
        date data_nasc
        string telefone
        string endereco
        string foto
        string bio
    }
    ACADEMIA {
        int id PK
        string nome
        string endereco
        string telefone
    }
    MATRICULA {
        int id PK
        int aluno_id FK
        int academia_id FK
        string plano "mensal, trimestral, semestral ou anual"
        date data_inicio
        date data_fim
        decimal valor
        boolean ativa
    }
    EXERCICIO {
        int id PK
        string nome
        string grupo_muscular
        text descricao
        string video
    }
    TREINO {
        int id PK
        int aluno_id FK
        int treinador_id FK
        string nome
        text descricao
    }
    REGISTRO_TREINO {
        int id PK
        int treino_id FK
        int exercicio_id FK
        int series
        int repeticoes
        float carga
    }
    AVALIACAO_FISICA {
        int id PK
        int aluno_id FK
        date data
        float peso
        float altura
        float imc "calculado"
        float percentual_gordura
        float cintura
    }
    DIETA {
        int id PK
        int aluno_id FK
        int treinador_id FK
        string nome
        string objetivo
        int calorias_diarias
        date criada_em
    }
    REFEICAO {
        int id PK
        int dieta_id FK
        string tipo
        time horario
        text alimentos
        int calorias
    }
    AVALIACAO_TREINADOR {
        int id PK
        int aluno_id FK
        int treinador_id FK
        int nota "1 a 5"
        text comentario
    }
    SOLICITACAO_TROCA {
        int id PK
        int aluno_id FK
        int treinador_atual_id FK
        int treinador_desejado_id FK
        int respondida_por_id FK
        text motivo
        string status "pendente, aprovada, recusada ou cancelada"
        text resposta
    }
```

## Regras que o banco e o código garantem

| Regra | Onde |
|---|---|
| CPF único e válido (dígitos verificadores) | `PerfilBase.cpf` + `validate_cpf` |
| Um aluno só avalia o mesmo treinador uma vez (a nota pode ser alterada) | restrição `uma_avaliacao_por_aluno_e_treinador` |
| O IMC é sempre calculado: peso ÷ altura², arredondado a 1 casa | `AvaliacaoFisica.save()` |
| `data_fim` da matrícula não pode ser anterior a `data_inicio` | `Matricula.clean()` |
| Um superusuário sempre tem `tipo = administrador` | `User.save()` |
| Um aluno só pode ter uma solicitação de troca pendente por vez | `TrocaCriar.form_valid()` |

## O que acontece ao excluir

| Ao excluir... | Também é removido | Fica sem vínculo |
|---|---|---|
| **Aluno** (pelo sistema, exclui também o usuário) | matrículas, treinos (e seus exercícios), dietas (e refeições), avaliações físicas, avaliações do treinador e pedidos de troca | — |
| **Treinador** (exclui também o usuário) | treinos e dietas que ele criou, avaliações que recebeu | alunos dele (ficam "sem treinador"); pedidos de troca que o citavam (o campo fica vazio) |
| **Academia** | matrículas dessa academia | — |
| **Exercício** | as linhas desse exercício nos treinos | — |
| **Treino** | seus exercícios | — |
| **Dieta** | suas refeições | — |
