/**
 * 10_Observacoes.gs
 * Leitura e verificação das 3 planilhas de Observações (Níveis 1, 2 e 3/4).
 */

function atualizarPlanilhaObsFormadorCursista2027() {
  var ss = openById_(EP2027_IDS.OBS_FORMADOR_CURSISTA);
  var rows = readSheetAsObjects_(ss, ['OBSERVACOES', 'Respostas', 'Sheet1']);
  return rows.length;
}

function atualizarPlanilhaObsTutorFormador2027() {
  var ss = openById_(EP2027_IDS.OBS_TUTOR_FORMADOR);
  var rows = readSheetAsObjects_(ss, ['OBSERVACOES', 'Respostas', 'Sheet1']);
  return rows.length;
}

function atualizarPlanilhaObsTecnicos2027() {
  var ss = openById_(EP2027_IDS.OBS_TECNICOS);
  var rows = readSheetAsObjects_(ss, ['OBSERVACOES', 'Respostas', 'Sheet1']);
  return rows.length;
}
