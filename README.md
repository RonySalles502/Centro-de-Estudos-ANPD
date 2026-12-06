# Centro de Estudos ANPD

Aplicativo de estudo local-first para o concurso de Especialista em Regulação de Proteção de Dados da Agência Nacional de Proteção de Dados (Cebraspe). É uma PWA estática: funciona offline depois do primeiro acesso e guarda o progresso apenas no navegador de quem usa.

## Independência em relação ao app da DPE

Este repositório não compartilha código, build nem armazenamento com o `centro-de-estudos-dpe`. O banco IndexedDB, os caches e o formato de backup usam o prefixo da instância (`anpd`), e o build falha se encontrar qualquer referência à DPE no pacote publicado. A publicação é feita em origem própria (Cloudflare Pages), para que o service worker de um app não apague o cache do outro.

## Conteúdo atual (pré-edital)

- `pwa/src/concurso.json`: cargo, banca, data prevista da prova, capacidade semanal, formato certo/errado e pesos provisórios (`oficial: false`).
- `pwa/src/program.json`: 25 tópicos do núcleo pré-edital, cada um ligado a uma faixa de artigos.
- `pwa/src/leituras.json`: normas divididas por artigo, com contagem de palavras e âncora do link oficial, medidas nas páginas oficiais. As Resoluções CD/ANPD nº 4/2023, 15/2024, 18/2024 e 32/2026 estão com tamanho estimado e sem divisão por artigo, porque o Diário Oficial estava indisponível na medição.
- `pwa/src/questoes/`: 60 questões certo/errado de LGPD, todas em situação `pendente`.
- `docs/conferencia/`: registro do trecho oficial que sustenta cada tópico e cada gabarito.

## Rodar localmente

```bash
npm test                  # testes de lógica (Node 22, sem dependências)
npm run build             # valida conteúdo e isolamento e gera pwa/dist
python3 -m http.server 8765 --directory pwa/dist
npm run e2e               # teste de fumaça no navegador (exige Playwright instalado)
```

## Publicação no Cloudflare Pages

1. No painel do Cloudflare, crie um projeto do tipo **Pages** conectado a este repositório.
2. Comando de build: `npm run build`. Diretório de saída: `pwa/dist`. Não há variáveis de ambiente.
3. Cada push na branch `main` gera novo deploy. O progresso dos usuários não é afetado por atualizações.

## Uso diário

- **Diagnóstico:** avalie cada tópico de 0 a 3. A partir de 20 questões respondidas num tópico, o desempenho passa a predominar sobre a autoavaliação.
- **Cronograma:** cada bloco lista os artigos do dia, com link para o texto oficial e o tempo estimado de cada um. O tempo vem do número de palavras do artigo, a 35 palavras por minuto (ajustável em `concurso.json`, campo `ritmo`). Fins de semana: teoria (100 min) e questões (50 min). Dias úteis: questões (50 min) e revisão e lei seca (50 min), em que primeiro entram as revisões de 1, 7 e 30 dias (lidas 3, 4 e 5 vezes mais rápido) e, no tempo que sobra, os próximos artigos. Marcar um bloco como feito registra a leitura daqueles artigos naquela data. Terminada a primeira leitura, a teoria e a lei seca passam a fazer a segunda leitura, por ordem de prioridade (que considera o desempenho nas questões), duas vezes mais rápida (`ritmo.fator_releitura`) e sem novas revisões espaçadas. O que não começa até a fase final aparece em "Fora do plano".
- **Leitor:** tocar num artigo do cronograma abre o texto dentro do app, com todos os artigos do bloco em sequência, funcionando offline. O texto foi capturado das páginas oficiais (data informada em cada artigo); o link "texto oficial" serve para conferência. Selecionar um trecho abre a barra de grifo (conceito, prazo/exceção, pegadinha ou limpar); cada artigo aceita anotação e marcação de dúvida. A aba Dados lista as dúvidas e permite copiá-las. Se o texto de um dispositivo mudar numa nova captura, os grifos dele deixam de ser aplicados e o app avisa.
- **Questões:** responda certo, errado ou em branco e marque a confiança. Em questão pendente, confira o fundamento e marque "confere" ou "contestar". Contestadas saem do seu banco; a lista pode ser copiada na aba Dados para correção.
- **Backup:** os dados ficam só no navegador. Exporte uma cópia pela aba Dados pelo menos uma vez por semana. Limpar os dados do navegador, usar modo privado ou mudar o endereço do site apaga o progresso.

## Ceder a outra pessoa

Basta enviar o link. Cada navegador mantém progresso próprio, sem conta nem servidor. Quem tiver o link acessa todo o conteúdo publicado. Para uma cópia com cronograma próprio, altere `instancia` no `concurso.json` antes de publicar a cópia.

## Quando o edital sair

Substituir `concurso.json` (com `oficial: true`, especialidades, pesos e formato) e `program.json` pelo conteúdo oficial, com o mapa de equivalência entre tópicos. Essa transição e as fases F1 a F3 fazem parte da Entrega 2.
