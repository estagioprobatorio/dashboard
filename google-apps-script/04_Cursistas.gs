/**
 * 04_Cursistas.gs
 * Preenche 01-FONTE-DADOS/CURSISTAS a partir da planilha Dados-SIGEP:
 * - Concursos-Cursistas (base QPM Ativo = "Sim", chave CPF + Linha Funcional)
 * - Pessoas-Cursistas   (enriquece RG, CGM, Email Google Education, Telefone por CPF)
 * - Vínculos-Cursistas  (enriquece Exercício/Modalidade/Início Vínculo por CPF + Linha Funcional, Vínculo = QPM)
 */

function atualizarPlanilhaCursistas2027() {
  var master = openById_(EP2027_IDS.GESTAO_TURMAS);
  var ssSigep = openById_(EP2027_IDS.DADOS_SIGEP);
  var ssCursistas = openById_(EP2027_IDS.CURSISTAS);

  var pessoas = readSheetAsObjects_(ssSigep, ['Pessoas-Cursistas']);
  var concursos = readSheetAsObjects_(ssSigep, ['Concursos-Cursistas']);
  var vinculos = readSheetAsObjects_(ssSigep, ['Vínculos-Cursistas', 'Vinculos-Cursistas']);
  var backup = readSheetAsObjects_(master, ['back up - cursistas 24092026']);

  // 1. Indexa Pessoas-Cursistas por CPF
  var pessoaByCpf = {};
  pessoas.forEach(function (p) {
    var cpf = normalizeCpf_(pickField_(p, ['CPF', 'cpf']));
    if (cpf) pessoaByCpf[cpf] = p;
  });

  // 2. Indexa Vínculos-Cursistas por "CPF|LF" (priorizando Vínculo === 'QPM')
  var vinculoByCpfLf = {};
  vinculos.forEach(function (v) {
    var cpf = normalizeCpf_(pickField_(v, ['CPF', 'cpf']));
    var lf = String(pickField_(v, ['Linha Funcional', 'LF'])).trim();
    if (!cpf) return;

    var tipoVinc = normalizeTextKey_(pickField_(v, ['Vínculo', 'Vinculo']));
    var key = cpf + '|' + lf;
    var atual = vinculoByCpfLf[key];

    if (!atual || tipoVinc === 'QPM') {
      vinculoByCpfLf[key] = v;
    }
    if (!vinculoByCpfLf[cpf] || tipoVinc === 'QPM') {
      vinculoByCpfLf[cpf] = v;
    }
  });

  // 3. Indexa backup por CPF e CGM (para turma anterior / Educação Especial)
  var backupByCpf = {};
  var backupByCgm = {};
  backup.forEach(function (b) {
    var cpf = normalizeCpf_(pickField_(b, ['cpf']));
    var cgm = normalizeDigits_(pickField_(b, ['cgm']));
    if (cpf) backupByCpf[cpf] = b;
    if (cgm) backupByCgm[cgm] = b;
  });

  var headers = [
    'nome_cursista', 'cpf', 'cgm', 'rg', 'e-mail', 'modalidade',
    'componente-suprimento', 'turma', 'periodo_ini', 'nre_exe', 'munic_exe',
    'componente_conc', 'telefone', 'Linha Funcional', 'Atua na Educação Especial?',
    'chave-sigep (CGM+lf concurso)',
  ];

  // 4. Filtra Concursos-Cursistas com QPM Ativo = "Sim"
  var concursosQpm = concursos.filter(function (c) {
    var qpmAtivo = normalizeTextKey_(pickField_(c, ['QPM Ativo', 'qpm_ativo']));
    return qpmAtivo === 'SIM';
  });

  var rows = concursosQpm.map(function (c) {
    var cpf = normalizeCpf_(pickField_(c, ['CPF', 'cpf']));
    var lf = String(pickField_(c, ['Linha Funcional', 'LF'])).trim();

    var p = (cpf && pessoaByCpf[cpf]) || {};
    var v = vinculoByCpfLf[cpf + '|' + lf] || vinculoByCpfLf[cpf] || {};

    var cgm = normalizeDigits_(pickField_(p, ['CGM', 'cgm']));
    var refB = (cpf && backupByCpf[cpf]) || (cgm && backupByCgm[cgm]) || {};
    var chaveSigep = cgm && lf ? cgm + '+' + lf : cgm;

    return {
      nome_cursista: String(pickField_(c, ['Nome']) || pickField_(p, ['Nome'])).trim(),
      cpf: cpf,
      cgm: cgm,
      rg: normalizeDigits_(pickField_(p, ['RG', 'rg'])),
      'e-mail': String(pickField_(p, ['Email Google Education', 'Email Microsoft', 'e-mail'])).trim().toLowerCase(),
      modalidade: '',
      'componente-suprimento': pickField_(v, ['Disciplina Exercício']) || pickField_(c, ['Disciplina Concurso']),
      turma: String(pickField_(refB, ['turma       ', 'turma'])).trim(),
      periodo_ini: formatDateBr_(pickField_(v, ['Início Vínculo']) || pickField_(c, ['Data Início Concurso'])),
      nre_exe: pickField_(v, ['NRE Exercício']) || pickField_(c, ['NRE Lotação']),
      munic_exe: pickField_(v, ['Município Exercício']) || pickField_(c, ['Município Lotação']),
      componente_conc: pickField_(c, ['Disciplina Concurso']),
      telefone: normalizeDigits_(pickField_(p, ['Telefone', 'telefone'])),
      'Linha Funcional': lf,
      'Atua na Educação Especial?': pickField_(refB, ['Atua na Educação Especial?']),
      'chave-sigep (CGM+lf concurso)': chaveSigep,
    };
  });

  return writeObjectsToSheet_(ssCursistas, 'CURSISTAS', headers, rows);
}
