/**
 * 07_Exonerados.gs
 * Preenche a planilha 02-DADOS-FILTRADOS/EXONERADOS.
 */

function atualizarPlanilhaExonerados2027() {
  var master = openById_(EP2027_IDS.GESTAO_TURMAS);
  var ssExonerados = openById_(EP2027_IDS.EXONERADOS);
  var fonteExo = readSheetAsObjects_(master, ['Cópia de EXONERADOS']);

  var headers = [
    'nome_cursista', 'email', 'cargo', 'componente', 'formacao_turma',
    'chamamento', 'data_chamamento', 'municipio', 'telefone', 'status', 'outros_dados',
  ];

  var rows = fonteExo.map(function (e) {
    return {
      nome_cursista: pickField_(e, ['Nome']),
      email: String(pickField_(e, ['Email'])).trim().toLowerCase(),
      cargo: pickField_(e, ['Cargo']),
      componente: pickField_(e, ['Disciplina']),
      formacao_turma: pickField_(e, ['Formacao_Turma']),
      chamamento: pickField_(e, ['Chamamento']),
      data_chamamento: formatDateBr_(pickField_(e, ['Data_Chamamento'])),
      municipio: pickField_(e, ['Municipios']),
      telefone: pickField_(e, ['Telefone']),
      status: pickField_(e, ['Status']) || 'EXONERADO',
      outros_dados: pickField_(e, ['Outros_Dados']),
    };
  });

  return writeObjectsToSheet_(ssExonerados, 'EXONERADOS', headers, rows);
}
