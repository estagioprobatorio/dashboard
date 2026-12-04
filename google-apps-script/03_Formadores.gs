/**
 * 03_Formadores.gs
 * Preenche a planilha FORMADORES a partir de:
 * - Dados-SIGEP (Pessoas-Formadores + Vinculos-Formadores, Ativo = Sim)
 * - TUTORES (aba FORMADOR-TUTOR + aba TUTORES para resolver o nome do tutor)
 *
 * Regras:
 * - Remove dia_da_semana, horario_inicial, horario_fim, turno, Link Classroom e cod-sere.
 * - Renomeia ano_formativo -> ano_formativo_atendido.
 * - Explode turmas separadas por vírgula em 1 linha por turma (deduplicado por CPF + turma).
 */

function atualizarPlanilhaFormadores2027() {
  var ssSigep = openById_(EP2027_IDS.DADOS_SIGEP);
  var ssFormadores = openById_(EP2027_IDS.FORMADORES);
  var ssTutores = openById_(EP2027_IDS.TUTORES);

  var pessoas = readSheetAsObjects_(ssSigep, ['Pessoas-Formadores', 'PESSOAS-FORMADORES']);
  var vinculos = readSheetAsObjects_(ssSigep, ['Vinculos-Formadores', 'Vínculos-Formadores', 'VINCULOS-FORMADORES']);
  var formadorTutor = readSheetAsObjects_(ssTutores, ['FORMADOR-TUTOR']);
  var tutoresLista = readSheetAsObjects_(ssTutores, ['TUTORES']);

  // Mapa de nome do tutor por CPF na planilha TUTORES
  var tutorNomeByCpf = {};
  tutoresLista.forEach(function (t) {
    var cpfT = normalizeCpf_(pickField_(t, ['cpf', 'CPF']));
    var nomeT = String(pickField_(t, ['tutores', 'nome', 'Nome'])).trim();
    if (cpfT && nomeT) tutorNomeByCpf[cpfT] = nomeT;
  });

  // Mapa FORMADOR-TUTOR por CPF e Nome do formador
  var ftByCpf = {};
  var ftByNome = {};
  formadorTutor.forEach(function (ft) {
    var cpfF = normalizeCpf_(pickField_(ft, ['cpf-formador', 'cpf_formador']));
    var nomeF = normalizeTextKey_(pickField_(ft, ['nome-formador', 'nome_formador']));
    if (cpfF) ftByCpf[cpfF] = ft;
    if (nomeF) ftByNome[nomeF] = ft;
  });

  // Mantém apenas vínculos ativos (Ativo = Sim)
  vinculos = vinculos.filter(function (v) {
    var ativo = normalizeTextKey_(pickField_(v, ['Ativo', 'ativo']));
    return !ativo || ativo === 'SIM';
  });

  // Indexa 1 vínculo principal por CPF (prioriza Vínculo = QPM)
  var vinculoPrincipalByCpf = {};
  var vinculoPrincipalByNome = {};
  vinculos.forEach(function (v) {
    var cpf = normalizeCpf_(pickField_(v, ['CPF', 'cpf', 'cpf_formador']));
    var nome = normalizeTextKey_(pickField_(v, ['Nome', 'nome', 'nome_formador', 'Servidor']));
    var tipo = normalizeTextKey_(pickField_(v, ['Vínculo', 'Vinculo']));

    if (cpf && (!vinculoPrincipalByCpf[cpf] || tipo === 'QPM')) {
      vinculoPrincipalByCpf[cpf] = v;
    }
    if (nome && (!vinculoPrincipalByNome[nome] || tipo === 'QPM')) {
      vinculoPrincipalByNome[nome] = v;
    }
  });

  var headers = [
    'nome_formador',
    'cpf_formador',
    'rg_formador',
    'email_formador',
    'telefone',
    'ano_formativo_atendido',
    'turma',
    'componente_turma',
    'tutor',
    'area-conhecimento',
    'nre_exercicio',
    'municipio_exercicio',
    'linha_funcional',
  ];

  var rows = [];
  var seenCpfTurma = {};
  var uniqueCpfs = {};

  function pushFormadorRows_(p, v, cpf, nome) {
    var ft = (cpf && ftByCpf[cpf]) || ftByNome[normalizeTextKey_(nome)] || {};
    var cpfTutor = normalizeCpf_(pickField_(ft, ['cpf-tutor', 'cpf_tutor']));
    var nomeTutor =
      (cpfTutor && tutorNomeByCpf[cpfTutor]) ||
      String(pickField_(ft, ['nome-tutor', 'tutor'])).trim();

    var turmasRaw = String(pickField_(v, ['Turma', 'turma'])).trim();
    var listaTurmas = turmasRaw
      ? turmasRaw.split(',').map(function (t) { return t.trim(); }).filter(Boolean)
      : [''];

    if (listaTurmas.length === 0) listaTurmas = [''];

    var baseKey = cpf || normalizeTextKey_(nome);
    if (baseKey) uniqueCpfs[baseKey] = true;

    listaTurmas.forEach(function (turmaItem) {
      var dedupKey = baseKey + '|' + normalizeTextKey_(turmaItem);
      if (seenCpfTurma[dedupKey]) return;
      seenCpfTurma[dedupKey] = true;

      rows.push({
        nome_formador: nome,
        cpf_formador: cpf,
        rg_formador: normalizeDigits_(pickField_(p, ['RG', 'rg'])),
        email_formador: String(
          pickField_(p, ['Email Google', 'Email Google Education', 'Email', 'e-mail', 'email']) ||
          pickField_(v, ['Email Google', 'Email', 'e-mail'])
        ).trim().toLowerCase(),
        telefone: normalizeDigits_(pickField_(p, ['Telefone', 'telefone', 'Celular']) || pickField_(v, ['Telefone', 'telefone'])),
        ano_formativo_atendido: pickField_(v, ['ano_formativo', 'ano_formativo_atendido', 'Ano Formativo']),
        turma: turmaItem,
        componente_turma: pickField_(v, ['Disciplina', 'Disciplina Exercício', 'Componente', 'componente_turma', 'componente']),
        tutor: nomeTutor,
        'area-conhecimento':
          pickField_(ft, ['area-formador']) ||
          pickField_(v, ['Área Exercício', 'Área', 'Area', 'area-conhecimento', 'Grupo Exercício']) ||
          pickField_(p, ['Área', 'area-conhecimento']),
        nre_exercicio: pickField_(v, ['NRE Atuação', 'NRE Exercício', 'NRE Lotação', 'NRE', 'nre']),
        municipio_exercicio: pickField_(v, ['Município Atuação', 'Município Exercício', 'Município Lotação', 'Município', 'municipio']),
        linha_funcional: pickField_(v, ['Linha Funcional', 'LF', 'linha_funcional']),
      });
    });
  }

  // 1. Percorre Pessoas-Formadores
  pessoas.forEach(function (p) {
    var cpf = normalizeCpf_(pickField_(p, ['CPF', 'cpf', 'cpf_formador']));
    var nome = String(pickField_(p, ['Nome', 'nome', 'nome_formador', 'Servidor'])).trim();
    if (!cpf && !nome) return;

    var v = (cpf && vinculoPrincipalByCpf[cpf]) || vinculoPrincipalByNome[normalizeTextKey_(nome)] || {};
    pushFormadorRows_(p, v, cpf, nome);
  });

  // 2. Garante formadores que existam apenas em Vinculos-Formadores
  vinculos.forEach(function (v) {
    var cpf = normalizeCpf_(pickField_(v, ['CPF', 'cpf', 'cpf_formador']));
    var nome = String(pickField_(v, ['Nome', 'nome', 'nome_formador', 'Servidor'])).trim();
    if (!cpf && !nome) return;

    pushFormadorRows_({}, v, cpf, nome);
  });

  var totalLinhas = writeObjectsToSheet_(ssFormadores, 'FORMADORES', headers, rows);
  return {
    formadoresUnicos: Object.keys(uniqueCpfs).length,
    totalLinhas: totalLinhas,
  };
}
