/**
 * 06_Administrativa.gs
 * Planilha ADMINISTRATIVA:
 * - Aba TECNICOS: entrada manual (NÃO sobrescreve).
 * - Aba TECNCO X TUTOR:
 *   Col A: cpf-tutor
 *   Col B: nome-tutor
 *   Col C: nre-tutor (origem: planilha TUTORES)
 *   Col D: cpf-tecnico-roteiro
 *   Col E: nome-tecnico-roteiro
 *   Col F: cpf-tecnico-acompanhamento
 *   Col G: nome-tecnico-acompanhamento
 */

function atualizarPlanilhaAdministrativa2027() {
  var ssAdm = openById_(EP2027_IDS.ADMINISTRATIVA);
  var ssTutores = openById_(EP2027_IDS.TUTORES);

  var tutores = readSheetAsObjects_(ssTutores, ['TUTORES']);
  var tecnicos = readSheetAsObjects_(ssAdm, ['TECNICOS']);
  var sheetNameTarget = ssAdm.getSheetByName('TECNCO X TUTOR')
    ? 'TECNCO X TUTOR'
    : (ssAdm.getSheetByName('TECNICO X TUTOR') ? 'TECNICO X TUTOR' : 'TECNCO X TUTOR');

  var atuais = readSheetAsObjects_(ssAdm, ['TECNCO X TUTOR', 'TECNICO X TUTOR']);

  // Preserva técnicos já vinculados manualmente na aba TECNCO X TUTOR
  var atualByTutorCpf = {};
  var atualByTutorNome = {};
  atuais.forEach(function (r) {
    var cpfT = normalizeCpf_(pickField_(r, ['cpf-tutor']));
    var nomeT = normalizeTextKey_(pickField_(r, ['nome-tutor']));
    if (cpfT) atualByTutorCpf[cpfT] = r;
    if (nomeT) atualByTutorNome[nomeT] = r;
  });

  // Mapa de técnicos para completar nome/CPF se apenas um dos dois estiver preenchido
  var tecByCpf = {};
  var tecByNome = {};
  tecnicos.forEach(function (t) {
    var cpf = normalizeCpf_(pickField_(t, ['cpf', 'CPF']));
    var nome = String(pickField_(t, ['nome', 'Nome'])).trim();
    if (cpf) tecByCpf[cpf] = nome;
    if (nome) tecByNome[normalizeTextKey_(nome)] = cpf;
  });

  var headers = [
    'cpf-tutor',
    'nome-tutor',
    'nre-tutor',
    'cpf-tecnico-roteiro',
    'nome-tecnico-roteiro',
    'cpf-tecnico-acompanhamento',
    'nome-tecnico-acompanhamento',
  ];

  var rows = tutores.map(function (t) {
    var cpfT = normalizeCpf_(pickField_(t, ['cpf', 'CPF']));
    var nomeT = String(pickField_(t, ['tutores', 'nome', 'Nome'])).trim();
    var nreT = String(pickField_(t, ['nre_tutor', 'nre-tutor', 'NRE'])).trim();

    var prev = (cpfT && atualByTutorCpf[cpfT]) || atualByTutorNome[normalizeTextKey_(nomeT)] || {};

    var cpfTecRot = normalizeCpf_(pickField_(prev, ['cpf-tecnico-roteiro']));
    var nomeTecRot = String(pickField_(prev, ['nome-tecnico-roteiro'])).trim();
    if (cpfTecRot && !nomeTecRot && tecByCpf[cpfTecRot]) nomeTecRot = tecByCpf[cpfTecRot];
    if (nomeTecRot && !cpfTecRot && tecByNome[normalizeTextKey_(nomeTecRot)]) cpfTecRot = tecByNome[normalizeTextKey_(nomeTecRot)];

    var cpfTecAcomp = normalizeCpf_(pickField_(prev, ['cpf-tecnico-acompanhamento']));
    var nomeTecAcomp = String(pickField_(prev, ['nome-tecnico-acompanhamento'])).trim();
    if (cpfTecAcomp && !nomeTecAcomp && tecByCpf[cpfTecAcomp]) nomeTecAcomp = tecByCpf[cpfTecAcomp];
    if (nomeTecAcomp && !cpfTecAcomp && tecByNome[normalizeTextKey_(nomeTecAcomp)]) cpfTecAcomp = tecByNome[normalizeTextKey_(nomeTecAcomp)];

    return {
      'cpf-tutor': cpfT,
      'nome-tutor': nomeT,
      'nre-tutor': nreT,
      'cpf-tecnico-roteiro': cpfTecRot,
      'nome-tecnico-roteiro': nomeTecRot,
      'cpf-tecnico-acompanhamento': cpfTecAcomp,
      'nome-tecnico-acompanhamento': nomeTecAcomp,
    };
  });

  return writeObjectsToSheet_(ssAdm, sheetNameTarget, headers, rows);
}
