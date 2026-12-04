/**
 * 11_DadosFinais.gs
 * Consolida os dados em memória diretamente a partir das planilhas individuais
 * (sem gravar abas Cursistas, Turmas ou Reservas2027 dentro de GESTÃO DE TURMAS EP [2027]).
 */

function limparAbasLegadasGestaoTurmas2027() {
  var master = openById_(EP2027_IDS.GESTAO_TURMAS);
  var removidas = [];
  ['Cursistas', 'Turmas', 'Reservas2027'].forEach(function (nome) {
    var sheet = master.getSheetByName(nome);
    if (sheet && master.getSheets().length > 1) {
      master.deleteSheet(sheet);
      removidas.push(nome);
    }
  });
  return removidas;
}

function getReservasSpreadsheet_() {
  var idCustom = PropertiesService.getScriptProperties().getProperty('ID_PLANILHA_RESERVAS_2027');
  return openById_(idCustom ? idCustom.trim() : EP2027_IDS.ADMINISTRATIVA);
}

function consolidarDadosEmMemoria2027() {
  var master = openById_(EP2027_IDS.GESTAO_TURMAS);
  var ssSigep = openById_(EP2027_IDS.DADOS_SIGEP);
  var ssNaoConc = openById_(EP2027_IDS.NAO_CONCLUINTES);
  var ssTurmas = openById_(EP2027_IDS.TURMAS);
  var ssFormadores = openById_(EP2027_IDS.FORMADORES);
  var ssTutores = openById_(EP2027_IDS.TUTORES);
  var ssObsCur = openById_(EP2027_IDS.OBS_FORMADOR_CURSISTA);
  var ssReservas = getReservasSpreadsheet_();

  var naoConcluintes = readSheetAsObjects_(ssNaoConc, ['NAO-CONCLUINTES']);
  var turmasFonte = readSheetAsObjects_(ssTurmas, ['TURMAS']);
  var formadores = readSheetAsObjects_(ssFormadores, ['FORMADORES']);
  var tutores = readSheetAsObjects_(ssTutores, ['TUTORES']);
  var obsCursistas = readSheetAsObjects_(ssObsCur, ['OBSERVACOES', 'Respostas', 'Sheet1']);
  var concursosSigep = readSheetAsObjects_(ssSigep, ['Concursos-Cursistas']);
  var dti = readSheetAsObjects_(master, ['DADOS_DTI']);
  var dist = readSheetAsObjects_(master, ['Distribuição formador por tutor']);
  var reservas = readSheetAsObjects_(ssReservas, ['Reservas2027']);

  // Contagem de formadores por CPF único
  var formadoresCpfSet = {};
  formadores.forEach(function (f) {
    var cpfF = normalizeCpf_(pickField_(f, ['cpf_formador', 'cpf']));
    var key = cpfF || normalizeTextKey_(pickField_(f, ['nome_formador']));
    if (key) formadoresCpfSet[key] = true;
  });
  var totalFormadoresUnicos = Object.keys(formadoresCpfSet).length;

  // Contagem de observações por CPF/CGM
  var obsCountByCpf = {};
  var obsCountByCgm = {};
  obsCursistas.forEach(function (o) {
    var cpf = normalizeCpf_(pickField_(o, ['cpf', 'CPF', 'cpf_cursista']));
    var cgm = normalizeDigits_(pickField_(o, ['cgm', 'CGM']));
    if (cpf) obsCountByCpf[cpf] = (obsCountByCpf[cpf] || 0) + 1;
    if (cgm) obsCountByCgm[cgm] = (obsCountByCgm[cgm] || 0) + 1;
  });

  // Chamamento por CPF + Linha Funcional
  var chamamentoByCpfLf = {};
  concursosSigep.forEach(function (r) {
    var cpf = normalizeCpf_(pickField_(r, ['CPF']));
    var lf = String(pickField_(r, ['Linha Funcional'])).trim();
    var ch = pickField_(r, ['Chamamento']);
    if (cpf && ch) {
      chamamentoByCpfLf[cpf + '|' + lf] = ch;
      if (!chamamentoByCpfLf[cpf]) chamamentoByCpfLf[cpf] = ch;
    }
  });

  var dtiByCpf = {};
  dti.forEach(function (r) {
    var cpf = normalizeCpf_(pickField_(r, ['CPF']));
    if (cpf) dtiByCpf[cpf] = r;
  });

  var formadorByTurma = {};
  formadores.forEach(function (f) {
    var key = normalizeTextKey_(pickField_(f, ['turma']));
    if (key && !formadorByTurma[key]) formadorByTurma[key] = f;
  });

  var tutorEmailByNome = {};
  tutores.forEach(function (t) {
    var key = normalizeTextKey_(pickField_(t, ['tutores']));
    if (key) tutorEmailByNome[key] = pickField_(t, ['email_educ', 'email_adm']);
  });

  var formadorEmailByNome = {};
  dist.forEach(function (d) {
    var key = normalizeTextKey_(pickField_(d, ['nome_formador']));
    if (key) formadorEmailByNome[key] = pickField_(d, ['e-mail_formador']);
  });

  var cursistas = naoConcluintes.map(function (c) {
    var cpf = normalizeCpf_(pickField_(c, ['cpf']));
    var cgm = normalizeDigits_(pickField_(c, ['cgm']));
    var lf = String(pickField_(c, ['Linha Funcional'])).trim();
    var dtiRef = (cpf && dtiByCpf[cpf]) || {};
    var chamamento =
      (cpf && (chamamentoByCpfLf[cpf + '|' + lf] || chamamentoByCpfLf[cpf])) ||
      pickField_(dtiRef, ['Chamamento']);
    var obsCount = (cpf && obsCountByCpf[cpf]) || (cgm && obsCountByCgm[cgm]) || 0;

    return {
      nome_cursista: pickField_(c, ['nome_cursista']),
      periodo_ini: formatDateBr_(pickField_(c, ['periodo_ini'])),
      cpf: cpf,
      rg: normalizeDigits_(pickField_(c, ['rg'])),
      cgm: cgm,
      email: String(pickField_(c, ['e-mail'])).trim().toLowerCase(),
      telefone_cursista: pickField_(c, ['telefone']),
      chamamento: chamamento,
      nre_exe: pickField_(c, ['nre_exe']),
      munic_exe: pickField_(c, ['munic_exe']),
      modalidade: '',
      componente: pickField_(c, ['componente-suprimento', 'componente_conc']),
      ano_formativo: '',
      observacoes_cursista: String(obsCount),
    };
  });

  var ocupadasPorTurma = {};
  reservas.forEach(function (r) {
    var idT = String(pickField_(r, ['id_classroom'])).trim();
    if (idT) ocupadasPorTurma[idT] = (ocupadasPorTurma[idT] || 0) + 1;
  });

  var turmas = turmasFonte.map(function (t) {
    var idClass = String(pickField_(t, ['codigo-classroom', 'id-turma'])).trim();
    var nomeTurma = String(pickField_(t, ['nome-turma-sere'])).trim();
    var fRef = formadorByTurma[normalizeTextKey_(nomeTurma)] || {};
    var nomeFormador = String(pickField_(fRef, ['nome_formador'])).trim();
    var nomeTutor = String(pickField_(fRef, ['tutor'])).trim();

    return {
      id_classroom: idClass,
      turmas: nomeTurma,
      link: pickField_(t, ['link-classroom']),
      dia_da_semana: pickField_(t, ['dia-da-semana']),
      horario_inicial: pickField_(t, ['horario-inicio']),
      horario_fim: pickField_(t, ['horario-fim']),
      turno: pickField_(t, ['turno']),
      componente_turma_suprida: pickField_(t, ['componente']) || pickField_(fRef, ['componente_turma']),
      vagas_totais: 40,
      vagas_ocupadas: ocupadasPorTurma[idClass] || 0,
      nome_formador: nomeFormador,
      email_formador:
        pickField_(fRef, ['email_formador']) ||
        formadorEmailByNome[normalizeTextKey_(nomeFormador)] ||
        '',
      tutor_responsavel: nomeTutor,
      email_tutor: tutorEmailByNome[normalizeTextKey_(nomeTutor)] || '',
    };
  });

  return {
    cursistas: cursistas,
    turmas: turmas,
    totalFormadoresUnicos: totalFormadoresUnicos,
    atualizadoEm: new Date().toISOString(),
  };
}

function consolidarPlanilhaDados2027() {
  limparAbasLegadasGestaoTurmas2027();
  var dados = consolidarDadosEmMemoria2027();
  return {
    cursistas: dados.cursistas.length,
    turmas: dados.turmas.length,
    formadoresUnicos: dados.totalFormadoresUnicos,
  };
}

function executarPipelineCompleto2027() {
  var inicio = new Date();
  var turmas = atualizarPlanilhaTurmas2027();
  var formadores = atualizarPlanilhaFormadores2027();
  var tutores = atualizarPlanilhaTutores2027();
  var cursistas = atualizarPlanilhaCursistas2027();
  var tecnicos = atualizarPlanilhaTecnicos2027();
  var adm = atualizarPlanilhaAdministrativa2027();
  var exonerados = atualizarPlanilhaExonerados2027();
  var concluintes = atualizarPlanilhaConcluintes2027();
  var naoConcluintes = atualizarPlanilhaNaoConcluintes2027();
  var dados = consolidarPlanilhaDados2027();

  try {
    notificarRevalidacaoVercel7h();
  } catch (e) {
    Logger.log('Aviso revalidação Vercel: ' + e);
  }

  return {
    duracaoSegundos: Math.round((new Date().getTime() - inicio.getTime()) / 1000),
    turmas: turmas,
    tutores: tutores,
    formadores: formadores,
    cursistas: cursistas,
    tecnicos: tecnicos,
    administrativa: adm,
    exonerados: exonerados,
    concluintes: concluintes,
    naoConcluintes: naoConcluintes,
    dados: dados,
  };
}

function executarEtapaPainel(etapaId) {
  var t0 = new Date().getTime();
  var countText = '';

  switch (etapaId) {
    case 'turmas':
      countText = atualizarPlanilhaTurmas2027() + ' turmas';
      break;
    case 'tutores':
      countText = atualizarPlanilhaTutores2027() + ' registros (Tutores + Vínculos)';
      break;
    case 'formadores':
      var fRes = atualizarPlanilhaFormadores2027();
      countText = fRes.formadoresUnicos + ' formadores (' + fRes.totalLinhas + ' turmas)';
      break;
    case 'cursistas':
      countText = atualizarPlanilhaCursistas2027() + ' cursistas QPM';
      break;
    case 'tecnicos':
      countText = atualizarPlanilhaTecnicos2027() + ' técnicos';
      break;
    case 'administrativa':
      countText = atualizarPlanilhaAdministrativa2027() + ' vínculos TECNCO X TUTOR';
      break;
    case 'obs_form_cur':
      countText = atualizarPlanilhaObsFormadorCursista2027() + ' observações lidas';
      break;
    case 'obs_tut_for':
      countText = atualizarPlanilhaObsTutorFormador2027() + ' observações lidas';
      break;
    case 'obs_tecnicos':
      countText = atualizarPlanilhaObsTecnicos2027() + ' observações lidas';
      break;
    case 'exonerados':
      countText = atualizarPlanilhaExonerados2027() + ' exonerados';
      break;
    case 'concluintes':
      countText = atualizarPlanilhaConcluintes2027() + ' concluintes';
      break;
    case 'nao_concluintes':
      countText = atualizarPlanilhaNaoConcluintes2027() + ' elegíveis 2027';
      break;
    case 'dados_finais':
      var res = consolidarPlanilhaDados2027();
      countText = res.cursistas + ' cursistas • ' + res.turmas + ' turmas • ' + res.formadoresUnicos + ' formadores';
      break;
    case 'revalidar_vercel':
      notificarRevalidacaoVercel7h();
      countText = 'Cache ISR (dados-ep) revalidado';
      break;
    default:
      throw new Error('Etapa desconhecida: ' + etapaId);
  }

  return {
    ok: true,
    etapaId: etapaId,
    resumo: countText,
    duracaoMs: new Date().getTime() - t0,
    horario: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'HH:mm:ss'),
  };
}
