/**
 * 08_Concluintes.gs
 * Preenche a planilha 02-DADOS-FILTRADOS/CONCLUINTES.
 */

function atualizarPlanilhaConcluintes2027() {
  var master = openById_(EP2027_IDS.GESTAO_TURMAS);
  var ssCursistas = openById_(EP2027_IDS.CURSISTAS);
  var ssConcluintes = openById_(EP2027_IDS.CONCLUINTES);

  var backupConc = readSheetAsObjects_(master, ['BACKUP CONCLUINTES-1CH']);
  var cursistas = readSheetAsObjects_(ssCursistas, ['CURSISTAS']);

  var headers = [
    'nome_cursista', 'cpf', 'cgm', 'rg', 'e-mail',
    'modalidade', 'componente', 'Linha Funcional', 'periodo_ini', 'motivo_conclusao',
  ];

  var seen = {};
  var rows = [];

  backupConc.forEach(function (c) {
    var cpf = normalizeCpf_(pickField_(c, ['cpf']));
    var cgm = normalizeDigits_(pickField_(c, ['cgm']));
    var key = cpf || cgm || normalizeTextKey_(pickField_(c, ['nome_cursista']));
    if (!key || seen[key]) return;
    seen[key] = true;

    rows.push({
      nome_cursista: pickField_(c, ['nome_cursista']),
      cpf: cpf,
      cgm: cgm,
      rg: normalizeDigits_(pickField_(c, ['rg'])),
      'e-mail': String(pickField_(c, ['e-mail'])).trim().toLowerCase(),
      modalidade: pickField_(c, ['modalidade']),
      componente: pickField_(c, ['componente']),
      'Linha Funcional': pickField_(c, ['Linha Funcional']),
      periodo_ini: '',
      motivo_conclusao: 'BACKUP_1CH',
    });
  });

  var corte = new Date(2026, 11, 31);
  cursistas.forEach(function (c) {
    var dtIni = parseDateFlexible_(pickField_(c, ['periodo_ini']));
    if (!dtIni) return;
    var dias = Math.floor((corte.getTime() - dtIni.getTime()) / (1000 * 60 * 60 * 24));
    if (dias < 1095) return;

    var cpf = normalizeCpf_(pickField_(c, ['cpf']));
    var cgm = normalizeDigits_(pickField_(c, ['cgm']));
    var key = cpf || cgm || normalizeTextKey_(pickField_(c, ['nome_cursista']));
    if (!key || seen[key]) return;
    seen[key] = true;

    rows.push({
      nome_cursista: pickField_(c, ['nome_cursista']),
      cpf: cpf,
      cgm: cgm,
      rg: normalizeDigits_(pickField_(c, ['rg'])),
      'e-mail': String(pickField_(c, ['e-mail'])).trim().toLowerCase(),
      modalidade: pickField_(c, ['modalidade']),
      componente: pickField_(c, ['componente-suprimento', 'componente_conc']),
      'Linha Funcional': pickField_(c, ['Linha Funcional']),
      periodo_ini: formatDateBr_(dtIni),
      motivo_conclusao: 'TEMPO_ESTAGIO_1095_DIAS',
    });
  });

  return writeObjectsToSheet_(ssConcluintes, 'CONCLUINTES', headers, rows);
}
