# Centro de Estudos ANPD — especificação de desenho

- **Situação:** aprovada por seções em 05/12/2026; aguardando revisão do texto consolidado
- **Base técnica:** derivação do repositório `centro-de-estudos-dpe` (PWA estática local-first, ADR-001)
- **Usuário principal:** candidato único, com possibilidade de cessão a terceiros por link

## 1. Contexto e premissas

O primeiro concurso para cargos efetivos da ANPD (Especialista em Regulação de Proteção de Dados, nível superior, quatro especialidades) terá organização do Cebraspe. Segundo o Termo de Referência divulgado pela imprensa especializada, as datas previstas são: edital em 18/12/2026, provas objetivas e discursivas em 18/04/2027 e homologação em 14/11/2027. A assinatura do contrato com a banca atrasou cerca de dez dias, de modo que as datas podem mudar. A prova objetiva abrange conhecimentos básicos e específicos; a discursiva tem uma questão comum e um estudo de caso por especialidade.

Até a publicação do edital, **não são conhecidos** o conteúdo programático, os pesos, o número de questões, o tipo de item (certo/errado ou múltipla escolha), os requisitos de formação por especialidade nem o nome das especialidades. Toda informação dessa natureza no sistema é provisória e marcada como `oficial: false`.

Premissas do usuário:

- formação em Administração e Engenharia Química, sem graduação em Direito; domínio prático de Direito Administrativo aplicado a contratações públicas;
- disponibilidade de até 2 h por dia útil e até 4 h por dia de fim de semana (teto de 18 h/semana); o planejamento usa **14 h/semana** como capacidade nominal, e o excedente é folga para recuperação;
- horizonte de cerca de 19 semanas até a prova prevista, com estimativa realista de 260 a 280 h líquidas.

Fontes: Direção Concursos, "Concurso ANPD: contrato com Cebraspe assinado; edital sai em dezembro" (https://www.direcaoconcursos.com.br/noticias/concurso-anpd-contrato-cebraspe-assinado); Folha Dirigida/Qconcursos, 01/12/2026 (https://folha.qconcursos.com/n/concurso-anpd-2026-banca-contratada-e-previsao-edital).

## 2. Requisito de independência

O sistema da ANPD não pode afetar o sistema da DPE, que está em uso por terceiros. Disso decorre:

1. **Repositório próprio e privado** (`centro-de-estudos-anpd`), criado por cópia do repositório da DPE, sem submódulo, import ou dependência de build compartilhada. Alterações futuras na DPE não se propagam, e vice-versa.
2. **Origem própria:** publicação no Cloudflare Pages (plano gratuito), em endereço `*.pages.dev` distinto. Motivo: o `sw.js` da DPE, na ativação, apaga todos os caches da origem que não sejam os seus; publicados ambos no GitHub Pages da mesma conta, os dois apps compartilhariam a origem `ronysalles502.github.io`, e o app da DPE apagaria o cache offline da ANPD.
3. **Namespaces exclusivos:** IndexedDB, chaves de `localStorage`, snapshots e caches com prefixo derivado do identificador de instância definido no `concurso.json` (padrão: `anpd`). A DPE usa `dpern_local`, `dpern_v7_state` e `centro-dpern-*`.
4. **Limpeza de cache restrita:** o service worker da ANPD apaga apenas caches com o seu próprio prefixo.
5. **Verificação automática:** o build falha se encontrar no código publicado o prefixo `dpern` ou qualquer chave de armazenamento da DPE.

O identificador de instância também viabiliza cópias personalizadas para terceiros (cronograma próprio) sem colisão de armazenamento.

## 3. Arquitetura herdada

Mantêm-se do ADR-001 da DPE: PWA estática sem CDN; progresso apenas em IndexedDB do navegador; snapshots locais periódicos; backup JSON com SHA-256 e cópia preventiva antes de restaurar; conteúdo com nome por hash e verificação de integridade; sessões encerradas com fotografia imutável das questões; nenhuma chamada a serviço externo em tempo de estudo.

Não se herdam: os perfis RN/SP, o programa e o banco de questões da DPE, o coletor de jurisprudência STF/STJ e a aplicação Python/SQLite legada.

**Refatoração central:** no `app.js` da DPE, os perfis estão fixados no código (ramificações `perfil==='SP'`, listas `['RN','SP']`, textos e regras de pontuação embutidos). Esses pontos passam a ser lidos do `concurso.json`. É a maior parcela do trabalho de engenharia da Entrega 1.

## 4. Modelo de dados

### 4.1 `concurso.json`

- `instancia`: identificador usado nos namespaces (seção 2);
- `cargo`, `banca`, `especialidades[]`, `especialidade_escolhida`;
- `data_prova`, `oficial` (booleano), `fonte` (URL do edital quando houver);
- `capacidade`: horas por dia útil, horas por dia de fim de semana e capacidade nominal semanal;
- `formato_objetiva`: tipo de item (`CE` ou `ME`), regra de pontuação, número de itens por bloco, quando conhecido;
- `formato_discursiva`: tipos de proposta, limite de linhas e tempo;
- `disciplinas[]`: código, nome, bloco (básicos/específicos) e peso.

Publicado o edital, troca-se o arquivo, sem alteração de código.

### 4.2 `program.json`

Cada tópico tem `id`, `disciplina`, `texto`, `peso`, `incidencia` (estimativa pré-edital), `origem` (`pre_edital` ou `edital`), `normas[]` (diploma, dispositivos, URL oficial) e, depois do edital, `equivale_a[]` (mapa de equivalência).

### 4.3 Questões

Campos: `id`, `tipo` (`CE`/`ME`), `topico`, `enunciado`, `gabarito` (`C`/`E` ou letra), `explicacao`, `fundamento` (diploma, dispositivo, URL oficial — obrigatório), `origem` (`autoral` ou `importada`), `situacao` (`pendente`, `conferida`, `contestada`) e `versao`.

### 4.4 Estado do usuário (IndexedDB)

Diagnóstico por tópico, histórico de respostas com nível de confiança, blocos do cronograma e sua execução, revisões programadas, lista "fora do plano", discursivas escritas e configurações locais.

## 5. Motor de planejamento

### 5.1 Diagnóstico e prioridade

- Autoavaliação inicial de 0 a 3 por tópico.
- A partir de 20 questões respondidas no tópico, a taxa de erro medida passa a predominar sobre a autoavaliação, corrigindo a tendência de superestimar áreas familiares.
- `prioridade = peso × lacuna × incidência`, em que a lacuna vai de 0 (domínio) a 1 (desconhecimento).

### 5.2 Distribuição semanal

- **Dia útil (cerca de 2 h):** dois blocos de cerca de 50 min — questões e revisão/lei seca.
- **Fim de semana (cerca de 4 h):** teoria nova (cerca de 2 h) e discursiva cronometrada (cerca de 1h30, a partir da F1).
- **Revisão espaçada:** 1, 7 e 30 dias após o estudo, com no máximo um bloco automático por dia.

### 5.3 Fases

| Fase | Período | Foco |
|---|---|---|
| F0 | até cerca de uma semana após o edital | diagnóstico e núcleo pré-edital (LGPD, regulação e agências) |
| F1 | base | cobertura por prioridade; discursiva semanal |
| F2 | 6 semanas finais | questões, simulados e discursivas; teoria nova só para lacuna crítica |
| F3 | última semana | revisão |

### 5.4 Replanejamento e triagem

- Todo domingo: absorção das pendências, recálculo das prioridades e regeneração da semana seguinte.
- Quando a demanda exceder a capacidade nominal, os tópicos de menor prioridade **saem do plano** e são listados em "fora do plano", com o motivo. Não há compressão silenciosa.
- O usuário pode reincluir manualmente um tópico; o sistema indica o que sai em troca.

### 5.5 Transição para o edital

Importação do programa oficial e mapa de equivalência entre tópicos pré-edital e oficiais. Diagnóstico, histórico e revisões são transferidos pelo mapa. Tópicos sem equivalente ficam sinalizados para decisão do usuário. As sessões históricas permanecem intactas (fotografia imutável).

## 6. Conteúdo

### 6.1 Questões

- **Autorais:** lotes por tópico redigidos a partir do texto oficial da norma, com fundamento obrigatório, entrando como `pendente`.
- **Conferência integrada ao estudo:** ao responder uma questão pendente, o usuário vê o fundamento e marca *confere* ou *contesta*. A questão contestada sai de circulação até ser corrigida. Simulados usam apenas questões conferidas.
- **Importadas:** questões reais trazidas pelo usuário (por exemplo, de plataformas licenciadas), armazenadas só no navegador, separadas e identificadas, sem publicação no repositório.
- **Pontuação certo/errado:** +1 acerto, −1 erro, 0 em branco.
- **Calibração de confiança** (certeza, dúvida, chute), reaproveitada do app TJ-CE: o saldo líquido por nível indica, com dados do próprio usuário, quando arriscar e quando deixar em branco.

### 6.2 Discursiva

- Propostas de dois tipos: questão comum e estudo de caso da especialidade escolhida.
- Editor com cronômetro e contagem de linhas conforme o `formato_discursiva`.
- Espelho por proposta, com grade no padrão Cebraspe (apresentação e estrutura, desenvolvimento dos aspectos cobrados, correção gramatical).
- **Exportação para correção externa:** pacote com proposta, resposta, espelho e grade, para correção fora do app. O app não chama serviço externo.

### 6.3 Normas

Lista de normas por tópico no `program.json`, com link oficial. O acompanhamento automático de resoluções e guias da ANPD fica fora do escopo até a Entrega 3 e só entra se ainda fizer sentido.

## 7. Verificação

O build rejeita o pacote quando houver:

- questão sem fundamento, ou com URL fora da lista de domínios oficiais permitidos (inicialmente `planalto.gov.br`, `gov.br/anpd`, `in.gov.br`);
- gabarito inválido para o tipo de item, ou tópico inexistente;
- `concurso.json` incompleto ou inconsistente com o programa;
- violação de isolamento (seção 2, item 5).

Testes automatizados: fórmula de prioridade; triagem com corte; pontuação certo/errado; distribuição semanal sobre a capacidade nominal; migração pré-edital → edital; backup e restauração.

## 8. Entregas

1. **Antes do edital:** cópia isolada com perfil em configuração e suporte a certo/errado; diagnóstico; planejador da F0; programa provisório do núcleo (LGPD e regulação); primeiro lote de cerca de 60 questões certo/errado de LGPD como `pendente`; deploy no Cloudflare Pages. Meta: em uso em cerca de uma semana.
2. **Após o edital:** importação do programa oficial e mapa de equivalência; fases F1 a F3; módulo de discursiva.
3. **Em seguida:** calibração de confiança; exportação de discursiva para correção; acompanhamento de normas, se pertinente.

## 9. Dependências do usuário

- Criar repositório **privado** vazio `centro-de-estudos-anpd` e conceder acesso de escrita para envio do código.
- Criar conta no Cloudflare Pages e conectar o repositório.
- Escolher a especialidade após o edital, conforme requisito de formação.

## 10. Riscos aceitos

- Progresso não sincroniza entre dispositivos; backup periódico é parte do uso.
- Quem receber o link acessa todo o conteúdo publicado, inclusive as questões autorais.
- O formato da prova pode divergir das premissas pré-edital; o desenho absorve isso por configuração, mas o banco autoral em certo/errado pode exigir conversão se o edital adotar múltipla escolha.
- Questões autorais não reproduzem fielmente o estilo da banca; as questões importadas compensam essa limitação.
