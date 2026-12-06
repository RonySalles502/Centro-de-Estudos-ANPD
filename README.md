# Centro de Estudos ANPD

Aplicativo de estudo local-first para o concurso de Especialista em Regulação de Proteção de Dados da Agência Nacional de Proteção de Dados (Cebraspe). É uma PWA estática: funciona offline depois do primeiro acesso e guarda o progresso apenas no navegador de quem usa.

## Independência em relação ao app da DPE

Este repositório não compartilha código, build nem armazenamento com o `centro-de-estudos-dpe`. O banco IndexedDB, os caches e o formato de backup usam o prefixo da instância (`anpd`), e o build falha se encontrar qualquer referência à DPE no pacote publicado. A publicação é feita em origem própria (Cloudflare Pages), para que o service worker de um app não apague o cache do outro.

## Conteúdo atual (pré-edital)

- `pwa/src/concurso.json`: cargo, banca, data prevista da prova, capacidade semanal, formato certo/errado e pesos provisórios (`oficial: false`).
- `pwa/src/program.json`: 25 tópicos do núcleo pré-edital, com normas e links oficiais.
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
- **Cronograma:** dias úteis com questões e revisão (cerca de 100 min); fins de semana com teoria nova e questões (cerca de 150 min). O que não cabe até o início da fase final aparece em "Fora do plano"; incluir um tópico manualmente desloca o último da fila.
- **Questões:** responda certo, errado ou em branco e marque a confiança. Em questão pendente, confira o fundamento e marque "confere" ou "contestar". Contestadas saem do seu banco; a lista pode ser copiada na aba Dados para correção.
- **Backup:** os dados ficam só no navegador. Exporte uma cópia pela aba Dados pelo menos uma vez por semana. Limpar os dados do navegador, usar modo privado ou mudar o endereço do site apaga o progresso.

## Ceder a outra pessoa

Basta enviar o link. Cada navegador mantém progresso próprio, sem conta nem servidor. Quem tiver o link acessa todo o conteúdo publicado. Para uma cópia com cronograma próprio, altere `instancia` no `concurso.json` antes de publicar a cópia.

## Quando o edital sair

Substituir `concurso.json` (com `oficial: true`, especialidades, pesos e formato) e `program.json` pelo conteúdo oficial, com o mapa de equivalência entre tópicos. Essa transição e as fases F1 a F3 fazem parte da Entrega 2.
