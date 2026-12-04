/**
 * 05_Tecnicos.gs
 * Lê técnicos de ADMINISTRATIVA -> aba TECNICOS (entrada manual) e sincroniza/normaliza em TECNICOS.
 */

function atualizarPlanilhaTecnicos2027() {
  var ssAdm = openById_(EP2027_IDS.ADMINISTRATIVA);
  var ssTecnicos = openById_(EP2027_IDS.TECNICOS);

  var headers = ['nome', 'cpf', 'rg', 'demanda', 'acompanhamento'];
  var admTecnicos = readSheetAsObjects_(ssAdm, ['TECNICOS']);
  var existentes = admTecnicos.length > 0 ? admTecnicos : readSheetAsObjects_(ssTecnicos, ['TECNICOS']);

  var normalizados = existentes.map(function (t) {
    return {
      nome: String(pickField_(t, ['nome', 'Nome', 'nome_tecnico'])).trim(),
      cpf: normalizeCpf_(pickField_(t, ['cpf', 'CPF', 'cpf_tecnico'])),
      rg: normalizeDigits_(pickField_(t, ['rg', 'RG'])),
      demanda: String(pickField_(t, ['demanda', 'Demanda', 'roteiro'])).trim(),
      acompanhamento: String(pickField_(t, ['acompanhamento', 'Acompanhamento'])).trim(),
    };
  });

  return writeObjectsToSheet_(ssTecnicos, 'TECNICOS', headers, normalizados);
}
