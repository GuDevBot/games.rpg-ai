# ROADMAP — RPG-AI

Este roadmap organiza a entrega do MVP descrito no [README.md](README.md) em
fases incrementais. Cada fase possui título, descrição e critérios de aceite
verificáveis.

## Fase 1 — Fundação do repositório e backend base (Feathers.js)

### Descrição

Consolidar a estrutura do repositório (`backend/`, `frontend/` e
`game-master-ai/`) e o backend Feathers.js com autenticação de usuários,
serviço de personagens e configuração de banco de dados e transporte em tempo
real.

### Critérios de aceite

- [ ] O repositório contém as pastas `backend/`, `frontend/` e `game-master-ai/`, cada uma com um README próprio explicando como executar o componente.
- [ ] O backend Feathers.js expõe o serviço de autenticação de usuários (registro, login e token JWT).
- [ ] O backend expõe o serviço de personagens persistindo `name`, `class` e o vínculo com o usuário autenticado.
- [ ] Endpoints REST e canais em tempo real (WebSocket) estão disponíveis e documentados.
- [ ] Os testes do backend cobrem autenticação, criação/listagem de personagens e os caminhos de erro (não autenticado, dados inválidos).
- [ ] `npm run compile` e `npm test` passam no diretório `backend/`.

## Fase 2 — Game Master com CrewAI

### Descrição

Implementar em `game-master-ai/` o agente de IA que atua como Mestre de RPG,
capaz de gerar o cenário inicial com base na classe do personagem e de
responder narrativamente às ações do jogador.

### Critérios de aceite

- [ ] O projeto `game-master-ai/` está configurado com CrewAI e possui instruções de instalação e execução no README.
- [ ] Existe um agente principal "Game Master" com papel, objetivo e backstory definidos.
- [ ] Existe uma operação que gera o cenário inicial a partir do nome e da classe do personagem.
- [ ] Existe uma operação que recebe uma ação do jogador e retorna uma resposta narrativa coerente com o histórico da sessão.
- [ ] A configuração de chaves de API e modelos é feita via variáveis de ambiente, sem segredos no repositório, acompanhada de um `.env.example`.
- [ ] Testes automatizados (com o provedor de IA mockado) cobrem a geração do cenário inicial, a resposta narrativa e falhas de entrada/execução.

## Fase 3 — Integração Backend ↔ Game Master

### Descrição

Conectar o serviço `backend/src/services/game-master` ao Game Master em
CrewAI, substituindo a resposta placeholder atual por chamadas reais ao
agente e mantendo o estado da sessão de jogo.

### Critérios de aceite

- [ ] A rota/serviço `game-master` no backend envia a ação do jogador ao Game Master e retorna a resposta narrativa ao cliente.
- [ ] O cenário inicial é gerado ao criar um personagem ou iniciar uma sessão de jogo.
- [ ] O histórico da sessão é preservado entre interações do mesmo personagem/usuário.
- [ ] Erros do Game Master (timeout, indisponibilidade, resposta inválida) são tratados e retornam erros HTTP claros.
- [ ] A comunicação usa configuração por variáveis de ambiente e nenhum segredo é versionado.
- [ ] Testes de integração (com o Game Master mockado) cobrem sucesso, preservação de contexto e cenários de falha.

## Fase 4 — Frontend Flutter

### Descrição

Construir o aplicativo Flutter com tela inicial de criação de personagem e
interface de chat para interação com o Mestre de RPG.

### Critérios de aceite

- [ ] A tela inicial permite informar **Nome** e **Classe** do personagem e iniciar a partida.
- [ ] A criação do personagem e o login são enviados ao backend e erros são exibidos ao usuário.
- [ ] A tela de chat exibe mensagens do jogador e do Mestre em tempo real, com campo de envio de ações.
- [ ] O cenário inicial retornado pelo backend é exibido como primeira mensagem do Mestre.
- [ ] O aplicativo possui testes de widget cobrindo o fluxo de início, envio de ação e exibição de erro.
- [ ] `flutter analyze` e `flutter test` passam no diretório `frontend/`.

## Fase 5 — Integração ponta a ponta e entrega do MVP

### Descrição

Validar o fluxo completo jogador → Flutter → Feathers.js → CrewAI → Feathers.js
→ Flutter, documentando a execução local e os requisitos do MVP.

### Critérios de aceite

- [ ] O fluxo completo (login, criação de personagem, cenário inicial, troca de ações e respostas narrativas) funciona de ponta a ponta em ambiente local.
- [ ] Os itens do checklist de "MVP Features" no `README.md` estão marcados e refletem o comportamento entregue.
- [ ] A documentação de execução local cobre backend, frontend, Game Master e variáveis de ambiente necessárias.
- [ ] O roteiro de teste manual do fluxo completo está documentado.
- [ ] Todos os testes de backend, Game Master e frontend passam e não há segredos versionados.
