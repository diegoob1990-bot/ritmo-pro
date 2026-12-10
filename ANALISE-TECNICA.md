# RitmoPro — estado técnico atualizado

## Base encontrada
- Next.js 16 / React 19 / PostgreSQL via Drizzle ORM.
- Já existiam cadastro de atleta, teste de 3 km, cálculo de ritmos e zonas, calendário de 12 semanas, registro de treinos e avaliação de fadiga/dor.
- O motor original limita o ciclo a 12 semanas; não há ciclo de 24 semanas para maratona.

## Alterações aplicadas nesta etapa
- Removida a inserção automática de atletas fictícios Lucas Andrade e Marina Costa na rota GET `/api/athletes`. Nenhum registro do Neon foi apagado.
- Criada tabela Drizzle `auth_users` e migração SQL `0001_auth_users.sql` para credenciais de aluno.
- Criados endpoints de login, primeiro acesso, sessão, logout e geração de código de ativação pelo treinador.
- Criada tela de login com perfis separados de treinador e aluno e ativação de conta do aluno.
- O cadastro do treinador solicita data de nascimento e gera código individual de primeiro acesso.
- Middleware protege APIs e restringe o aluno aos próprios dados.
- Endpoint de treino valida propriedade do treino; aluno só pode registrar conclusão, não reabrir/resetar treino.
- Implementada exclusão de aluno no endpoint e botão de confirmação na interface do treinador.
- TypeScript validado com `npm run typecheck` sem erros após as alterações.

## Validação ainda pendente
- `npm run build` não foi concluído neste ambiente: falta o binário SWC do Next para Linux e o ambiente não conseguiu baixá-lo por indisponibilidade de rede. O `npm ci` também não completou por falha de acesso ao registry.
- Lint ainda não foi concluído neste ambiente.
- Migração ainda não foi executada no Neon; é necessário revisar o journal/snapshot Drizzle e testar em homologação antes de produção.
- Implementar rate limiting e proteção contra tentativas automatizadas no login/ativação, política de revogação de sessões e testes de segurança/CSRF.
- Implementar redefinição de senha pelo treinador e interface de gestão de acessos existentes.
- Revisar cientificamente a progressão dos ciclos, especialmente o volume semanal e os longões da maratona, com testes de geração e validação de treinador antes da produção.
- Concluir PWA, deploy HTTPS, testes completos e homologação com banco isolado.

## Segredos
O `.env.local` original não deve ser incluído no pacote. Rotacione a senha do Neon antes de publicar, pois ela foi exposta em material compartilhado anteriormente. Use somente `.env.local` local e variáveis seguras no provedor de hospedagem.

## Atualização — 09/12/2026

- A interface `AuthScreen` está integrada ao `RunningCoachApp`: login de treinador/aluno, primeiro acesso e consulta da sessão.
- O treinador agora tem ação na interface para gerar ou redefinir o acesso do aluno selecionado. A API reemite código de uso único, invalida a senha anterior e devolve o código apenas nessa resposta.
- A ativação do aluno usa atualização condicional (`activationCodeHash` ainda igual e `passwordHash IS NULL`), evitando reutilização concorrente do mesmo código.
- Verificação executada: `npm run typecheck` passou após essas alterações.
- Verificação pendente: `npm run build` não iniciou porque o pacote opcional nativo SWC para Linux não está presente no `node_modules` recebido. O ESLint também não pôde ser validado porque os executáveis `.bin` vieram sem permissão de execução; a chamada direta ao ESLint excedeu o tempo disponível.
- A migração `0001_auth_users.sql` continua sem aplicação no banco Neon. Não foi feita alteração em dados reais.
- Ainda não é uma versão pronta para produção: falta validação de build em ambiente com SWC, revisão completa de segurança/rate limiting, testes de integração com banco e expansão real dos ciclos de treino (incluindo maratona de 24 semanas).


## Atualização — continuidade do desenvolvimento

- Removido o limite artificial de 20 alunos da rota de cadastro. O sistema não impõe teto fixo de alunos.
- Adicionado objetivo Maratona (42 km) ao cadastro e aos rótulos do aplicativo.
- O motor de treinamento agora mantém 12 semanas para os objetivos existentes e gera 24 semanas para maratona, divididas em base (1–6), desenvolvimento (7–12), preparação específica (13–20) e polimento (21–24).
- O calendário apresenta as 24 semanas e as quatro fases para o objetivo de maratona. O painel exibe o total correto do ciclo.
- A semana 24 contém a prova-alvo de 42,2 km; o volume de longões progride até um teto de 32 km antes do polimento.
- O ciclo de acesso para maratona foi ajustado para 180 dias; os demais objetivos permanecem em 90 dias.
- A validação `npm run typecheck` passou após as mudanças.
- Ainda falta validar a lógica de volume por perfil e frequência semanal com testes de unidade e revisão técnica de treinador; a maratona não deve ser considerada pronta para produção até essa etapa, build de produção, homologação e testes de banco/segurança.


## Revisão adicional — ligação do ciclo de maratona e segurança

- Corrigida a rota de registro do teste inicial: agora chama `generateTrainingPlan`, que escolhe 24 semanas para objetivo `42km` e 12 semanas para os demais objetivos. Antes, a rota chamava explicitamente a função legada de 12 semanas, apesar da interface exibir 24.
- A resposta da API de geração agora informa `cycleWeeks` para permitir conferência do ciclo liberado.
- Mantido alias legado `generateTwelveWeekPlan` para não quebrar o módulo de dados demonstrativos ainda presente, mas sem chamadas de seed na inicialização normal.
- Incluído aviso no cadastro: teste de 3 km estima ritmos, mas não comprova preparo para maratona; treinador deve avaliar base, volume, histórico, saúde e longões antes de liberar o ciclo.
- `npm run typecheck`: aprovado após as alterações.
- `npm run build`: bloqueado antes da compilação do projeto pela ausência dos binários SWC nativos do Next.js para Linux.
- ESLint: execução direta excedeu o tempo disponível; não declarar lint aprovado.
- Segurança pendente: não há rate limiting persistente de login/ativação nem revogação imediata de sessão. Não liberar em produção antes de implementar e testar esses controles.
- Banco pendente: não há conexão de homologação disponível nesta sessão; migração não executada e nenhum registro Neon alterado.

## Endurecimento adicional — 09/12/2026
- Middleware passou a validar o cabeçalho `Origin` em requisições mutáveis (POST/PUT/PATCH/DELETE), bloqueando origens diferentes do host da aplicação quando o cabeçalho está presente.
- Verificação de senha agora valida o formato/tamanho do hash scrypt antes de executar a derivação, evitando entradas malformadas.
- Validação do token de sessão agora exige tipos e formatos coerentes para `sub`, `role`, `athleteId` e `exp`.
- `npm run typecheck`: aprovado após as alterações.
- Build tentado diretamente pelo executável JS do Next: falhou antes da compilação por ausência de `@next/swc-linux-x64-gnu`/binário SWC. A tentativa de instalar o pacote excedeu o tempo limite por indisponibilidade do registry.
- `npm run build` pelo script também não executa neste container porque o shim `node_modules/.bin/next` não tem permissão de execução. Isso é um problema do ambiente empacotado, além da ausência do SWC.
- Rate limiting persistente, revogação imediata de sessão, testes automatizados/integrados, migração em homologação e deploy HTTPS continuam pendentes. Não declarar produção pronta.


## Continuação — limitação persistente de tentativas
- Criada tabela `auth_rate_limits` e migração `0002_auth_rate_limits.sql` para controlar tentativas por IP e endpoint no PostgreSQL, com janela de 15 minutos e bloqueio após 10 falhas.
- Login de treinador/aluno e ativação de aluno consultam e atualizam o limitador persistente; tentativas bem-sucedidas limpam o contador.
- Chaves de IP são armazenadas como hash HMAC-SHA256 derivado de `AUTH_SECRET`; o IP bruto não é persistido.
- `npx tsc --noEmit`: aprovado após a implementação.
- A migração 0002 não foi aplicada a nenhum banco. Antes de produção, aplique 0001 e 0002 em homologação e valide com teste de concorrência.
- Build ainda bloqueado pela ausência dos binários SWC Linux no ambiente. Revogação imediata de sessão ainda não implementada; sessões assinadas atuais podem permanecer válidas até expirar.


## Revisão de acesso e musculação — 10/12/2026

- Corrigido o bloqueio de assinatura no proxy de API: aluno com assinatura expirada, cancelada ou sem cadastro de atleta não acessa treinos, avaliações ou demais endpoints; somente `/api/auth/me` e logout continuam liberados para exibir o aviso e sair.
- `/api/auth/me` informa `planExpired` e `planEndDate`; a tela de login consulta esse status logo após autenticar, inclusive para aluno que já venceu o plano.
- Regra de prazo: objetivos regulares = 90 dias; maratona = 180 dias (ciclo de 24 semanas). A validade é conferida no servidor a cada requisição. Não foi criada data de prova separada: o término do ciclo de maratona é o marco de bloqueio já definido pelo prazo de 180 dias.
- Alternativas de exercícios da musculação agora são selecionáveis no detalhe do treino. Se a semana não tiver sessão apesar de o cadastro indicar dias de musculação, a tela oferece uma rotina leve alternativa sem aparelhos.
- Corrigido também um fechamento JSX inválido na tela de disponibilidade de corrida que impedia a análise sintática do projeto.
- Verificação: `tsc --noEmit` foi executado globalmente. Depois de corrigido o erro de sintaxe preexistente, a análise avançou e passou a apontar ausência das dependências instaladas (`next`, `react`, `drizzle-orm`, `@types/node` etc.) neste ambiente. Portanto, typecheck completo e build de produção continuam pendentes de `npm ci` em máquina com acesso ao registry.
- Nenhuma migração foi aplicada ao Neon e nenhum dado de produção foi alterado. Antes de liberar, instalar dependências, rodar `npm run typecheck`, `npm run lint`, `npm run build`, aplicar as migrações em homologação e testar login, expiração, renovação e permissões com contas reais de teste.
