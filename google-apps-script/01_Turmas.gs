/**
 * 01_Turmas.gs
 * Preenche a planilha 01-FONTE-DADOS/TURMAS.
 */

function atualizarPlanilhaTurmas2027() {
  var master = openById_(EP2027_IDS.GESTAO_TURMAS);
  var ssTurmas = openById_(EP2027_IDS.TURMAS);

  var classAtual = readSheetAsObjects_(master, ['Classroom-atualizado']);
  var turmasArq = readSheetAsObjects_(master, ['TURMAS ARQUIVADAS']);
  var ajustes = readSheetAsObjects_(master, ['Ajustes Class - provisoria']);

  var arqById = {};
  var arqByNome = {};
  turmasArq.forEach(function (t) {
    var idC = String(pickField_(t, ['id_classroom', 'codigo-turma-class-dti'])).trim();
    var nomeT = normalizeTextKey_(pickField_(t, ['turma', 'nome-class']));
    if (idC) arqById[idC] = t;
    if (nomeT) arqByNome[nomeT] = t;
  });

  var ajusteByTurma = {};
  ajustes.forEach(function (a) {
    var nomeT = normalizeTextKey_(pickField_(a, ['Turma', 'turma']));
    if (nomeT) ajusteByTurma[nomeT] = a;
  });

  var headers = [
    'cod-curso', 'curso-sere', 'cod-disciplina', 'disc-sere', 'componente',
    'cod-sere', 'ano-formativo', 'id-turma', 'turno', 'dia-da-semana',
    'horario-inicio', 'horario-fim', 'nome-turma-sere', 'link-classroom', 'codigo-classroom',
  ];

  var rows = [];
  var seen = {};
  classAtual.forEach(function (c) {
    var idClass = String(pickField_(c, ['ID Classroom', 'id'])).trim();
    var nomeTurma = String(pickField_(c, ['Turma Classroom', 'Nome da Turma', 'Turma', 'nome da turma'])).trim();
    if (!idClass && !nomeTurma) return;

    var key = idClass || normalizeTextKey_(nomeTurma);
    if (seen[key]) return;
    seen[key] = true;

    var refArq = (idClass && arqById[idClass]) || arqByNome[normalizeTextKey_(nomeTurma)] || {};
    var refAjuste = ajusteByTurma[normalizeTextKey_(nomeTurma)] || {};

    rows.push({
      'cod-curso': pickField_(c, ['código curso']) || pickField_(refAjuste, ['Codigo curso']),
      'curso-sere': pickField_(c, ['Curso']),
      'cod-disciplina': pickField_(refAjuste, ['Codigo Componente']),
      'disc-sere': pickField_(refArq, ['componente_turma']),
      'componente': pickField_(refArq, ['componente_turma']) || pickField_(c, ['Curso']),
      'cod-sere': pickField_(refArq, ['cod-sere']) || pickField_(c, ['códTurma']),
      'ano-formativo': pickField_(refArq, ['ano_formativo']) || pickField_(c, ['Seção']),
      'id-turma': pickField_(c, ['id']) || pickField_(refArq, ['cod_turma']) || idClass,
      'turno': pickField_(c, ['Turno']) || pickField_(refArq, ['turno']),
      'dia-da-semana': pickField_(refArq, ['dia_da_semana']),
      'horario-inicio': pickField_(refArq, ['horario_inicial']),
      'horario-fim': pickField_(refArq, ['horario_fim']),
      'nome-turma-sere': nomeTurma,
      'link-classroom': pickField_(c, ['Link Oficial da Turma', 'Link do Classroom (alternateLink)', 'link class']) || pickField_(refArq, ['Link Classroom']),
      'codigo-classroom': idClass || pickField_(c, ['Código de Convite', 'Código AK']),
    });
  });

  return writeObjectsToSheet_(ssTurmas, 'TURMAS', headers, rows);
}
