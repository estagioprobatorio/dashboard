/**
 * 09_NaoConcluintes.gs
 * Preenche a planilha 02-DADOS-FILTRADOS/NAO-CONCLUINTES (cursistas elegíveis para 2027).
 */

function atualizarPlanilhaNaoConcluintes2027() {
  var ssCursistas = openById_(EP2027_IDS.CURSISTAS);
  var ssConcluintes = openById_(EP2027_IDS.CONCLUINTES);
  var ssExonerados = openById_(EP2027_IDS.EXONERADOS);
  var ssNaoConcluintes = openById_(EP2027_IDS.NAO_CONCLUINTES);

  var cursistas = readSheetAsObjects_(ssCursistas, ['CURSISTAS']);
  var concluintes = readSheetAsObjects_(ssConcluintes, ['CONCLUINTES']);
  var exonerados = readSheetAsObjects_(ssExonerados, ['EXONERADOS']);

  var excluidosCpf = {};
  var excluidosCgm = {};
  var excluidosEmail = {};

  concluintes.forEach(function (c) {
    var cpf = normalizeCpf_(pickField_(c, ['cpf']));
    var cgm = normalizeDigits_(pickField_(c, ['cgm']));
    var em = String(pickField_(c, ['e-mail'])).trim().toLowerCase();
    if (cpf) excluidosCpf[cpf] = true;
    if (cgm) excluidosCgm[cgm] = true;
    if (em) excluidosEmail[em] = true;
  });

  exonerados.forEach(function (e) {
    var em = String(pickField_(e, ['email'])).trim().toLowerCase();
    if (em) excluidosEmail[em] = true;
  });

  var headers = [
    'nome_cursista', 'cpf', 'cgm', 'rg', 'e-mail', 'modalidade',
    'componente-suprimento', 'turma', 'periodo_ini', 'nre_exe', 'munic_exe',
    'componente_conc', 'telefone', 'Linha Funcional', 'Atua na Educação Especial?',
    'chave-sigep (CGM+lf concurso)',
  ];

  var elegiveis = cursistas.filter(function (c) {
    var cpf = normalizeCpf_(pickField_(c, ['cpf']));
    var cgm = normalizeDigits_(pickField_(c, ['cgm']));
    var em = String(pickField_(c, ['e-mail'])).trim().toLowerCase();
    if (cpf && excluidosCpf[cpf]) return false;
    if (cgm && excluidosCgm[cgm]) return false;
    if (em && excluidosEmail[em]) return false;
    return Boolean(cpf || cgm);
  });

  return writeObjectsToSheet_(ssNaoConcluintes, 'NAO-CONCLUINTES', headers, elegiveis);
}
