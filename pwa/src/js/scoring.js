// pwa/src/js/scoring.js
export function corrigir(questao, resposta) {
  if (resposta === 'B') return null;
  if (resposta !== 'C' && resposta !== 'E') throw new Error(`resposta inválida: ${resposta}`);
  return resposta === questao.gabarito;
}

export function placar(itens, pontuacao) {
  let acertos = 0, erros = 0, brancos = 0;
  for (const i of itens) { if (i.correta === true) acertos++; else if (i.correta === false) erros++; else brancos++; }
  return { acertos, erros, brancos, liquido: acertos * pontuacao.acerto + erros * pontuacao.erro + brancos * pontuacao.branco };
}
