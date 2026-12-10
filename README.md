# RitmoPro

Aplicação Next.js para acompanhamento de treinamento de corrida, com PostgreSQL/Neon e Drizzle ORM.

## Requisitos
- Node.js 20.9 ou superior
- PostgreSQL (Neon recomendado)

## Configuração local
1. Instale as dependências com `npm ci`.
2. Copie `.env.example` para `.env.local`.
3. Preencha `DATABASE_URL`, `AUTH_SECRET` (segredo aleatório com pelo menos 32 caracteres), `COACH_LOGIN` e `COACH_PASSWORD`.
4. Após validar o histórico de migrações e fazer backup do banco, aplique as migrações com `npx drizzle-kit migrate`.
5. Inicie com `npm run dev`.

## Autenticação
- Treinador: entra com `COACH_LOGIN` e `COACH_PASSWORD`.
- Aluno: o treinador cadastra o aluno e gera um código individual de ativação. O aluno usa data de nascimento + código para criar senha (mínimo 10 caracteres). Depois entra com data de nascimento + senha.
- As senhas dos alunos são armazenadas com scrypt. O código de ativação é armazenado como hash e consumido uma única vez.
- Login e ativação têm limitação persistente de tentativas por IP (10 falhas por janela de 15 minutos), usando a tabela `auth_rate_limits` (migração 0002).

## Scripts
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `npm run dev`

## Funcionalidades presentes no código
- Login separado de treinador e aluno; primeiro acesso por data de nascimento + código de uso único.
- Cadastro de alunos sem limite fixo de quantidade.
- Acesso do aluno restrito ao próprio cadastro e aos próprios registros.
- Teste de 3 km para estimar ritmos e zonas, com geração de plano de 12 semanas para os objetivos regulares e 24 semanas para maratona.
- Registro de treinos, fadiga, esforço percebido e dor; acompanhamento de peso, alertas e evolução.
- Ciclo de acesso de 90 dias para objetivos regulares e 180 dias para maratona.

## Pendências antes de produção (não liberar alunos ainda)
- O build de produção não foi validado neste ambiente porque o pacote nativo SWC para Linux está ausente no `node_modules` recebido. O lint também não concluiu dentro do tempo disponível.
- A migração `0001_auth_users.sql` ainda não foi aplicada nem testada em banco de homologação. O banco real não foi alterado.
- A limitação persistente foi implementada no código, mas precisa ser validada em homologação. Revogação imediata de sessão ainda está pendente; tokens assinados podem permanecer válidos até expirar. Proteção de origem também precisa de teste de ponta a ponta.
- Criar testes automatizados do motor de treinamento e homologar os volumes/longões por nível, frequência semanal e histórico real. O teste de 3 km sozinho não comprova preparo para maratona; o treinador precisa avaliar a base do atleta antes de liberar o ciclo.
- Concluir PWA, deploy HTTPS, configuração de domínio e testes de ponta a ponta com contas reais de homologação.
- Revisar o histórico Drizzle/journal/snapshot antes de novas migrações e fazer backup do banco.

Nenhum dado real do Neon foi apagado ou migrado por este trabalho. Não publique `.env.local`, `DATABASE_URL`, senhas ou tokens. Rotacione a senha do Neon antes de qualquer publicação, pois a credencial original esteve em material compartilhado anteriormente.

Nunca publique `.env.local`, `DATABASE_URL`, senhas ou tokens.

## Situação de publicação
Este pacote é uma versão de desenvolvimento revisada, não uma implantação pronta para alunos. Antes de publicar: configure variáveis de ambiente seguras (`DATABASE_URL`, `AUTH_SECRET` com pelo menos 32 caracteres, `COACH_LOGIN`, `COACH_PASSWORD`), rotacione a senha antiga do Neon, aplique e valide migrações em banco de homologação, implemente rate limiting persistente e revogação de sessões, execute testes de integração e valide `next build` em ambiente Linux com o SWC correspondente instalado. Não use o banco de produção para homologação.

## Homologação e publicação

1. Crie um banco PostgreSQL **separado** para homologação. Não use o banco de produção para testes.
2. Configure `DATABASE_URL` localmente e aplique em ordem os SQLs `drizzle/0001_auth_users.sql`, `drizzle/0002_auth_rate_limits.sql` e `drizzle/0003_auth_sessions.sql` nesse banco.
3. Configure `TEST_DATABASE_URL` com a URL do banco de homologação e execute `node scripts/smoke-db.mjs`. O script recusa usar a mesma URL de `DATABASE_URL` e executa as verificações dentro de uma transação revertida.
4. Configure `AUTH_SECRET` com pelo menos 32 caracteres aleatórios, `COACH_LOGIN` e `COACH_PASSWORD` fortes. Não reutilize segredos expostos anteriormente.
5. Publique pelo Git conectado ao Vercel, defina as variáveis de ambiente no painel do projeto para Production/Preview, use o domínio HTTPS fornecido e faça o primeiro deploy em Preview.
6. Execute os testes de login, ativação, redefinição, logout, isolamento de dados entre dois alunos e registro de treinos no Preview antes de promover para Production.
7. Aplique as três migrações no banco de produção somente após backup e homologação bem-sucedida. Nunca execute os testes de smoke no banco de produção.

O arquivo `vercel.json` seleciona a região de São Paulo (`gru1`) e adiciona cabeçalhos HTTP básicos. A publicação ainda exige uma conta Vercel e acesso ao repositório Git do proprietário.

### Reparo das tabelas de autenticação no Neon

Se o login retornar `42P01` / `relation auth_rate_limits does not exist`, abra o SQL Editor do projeto Neon correto e execute o conteúdo de `drizzle/0004_auth_runtime_tables.sql`. Isso cria, de forma idempotente, as tabelas de limite de tentativas e sessões. Confirme que o compute do Neon está ativo antes de testar novamente.

### Regras de duração e musculação

- Planos regulares: 90 dias de acesso.
- Plano de maratona (42 km): 180 dias de acesso.
- A musculação pode ser configurada de 0 a 7 dias por semana; com 0 dias, nenhuma sessão de força é gerada.
- As sessões incluem opções de substituição com halteres, elásticos ou peso corporal quando o aparelho indicado não estiver disponível.


## Controle de acesso e alternativas de musculação — 10/12/2026

- O acesso do aluno é verificado no servidor em toda chamada de API. O plano padrão expira em 90 dias; o ciclo de maratona (24 semanas) expira em 180 dias. Ao vencer ou ser marcado como encerrado, o aluno mantém somente a consulta do status e o logout; treinos e demais endpoints ficam bloqueados.
- O bloqueio é calculado pela data final e pelo status da assinatura no banco, não depende de o aluno fechar ou atualizar a tela. O treinador continua podendo entrar e renovar o ciclo pela área de gestão.
- Na tela de musculação, cada exercício com alternativas agora permite selecionar a substituição quando o aparelho não estiver disponível. Se uma semana não tiver sessão apesar de o aluno ter musculação contratada na disponibilidade, a tela apresenta uma sequência alternativa sem aparelhos.
- Para publicar, aplique as migrações Drizzle pendentes em um banco de homologação primeiro. Não execute migrações diretamente no banco de produção sem backup e conferência.
