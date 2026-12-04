/**
 * 00_ConfigEHelpers.gs
 * Configuração central (IDs oficiais de links-pastas.csv), utilitários e menu do projeto único.
 */

var EP2027_IDS = {
  GESTAO_TURMAS: '1Z-DxpJ_9dFwHiwiYN5AJ_yitu2PXxWw4WiCAG89hplE',

  // 01-FONTE-DADOS
  DADOS_SIGEP: '11Nf27TUlV-QGOxJCA9XCs4W3Izr1cTipz15OPcu4Wds',
  CURSISTAS: '1BodiADfWyyXpJjThnK1Fm3CScMEUqzJUpicxOvw0LF0',
  FORMADORES: '1p5lpwQoTTksLSXyOLUM2-XK0hYPbY30PZG2_HW6dUkc',
  TUTORES: '1om0RSk8CLNj_6ook5c4CYCNvWf4vgIxHvTr5vhCtTSg',
  TURMAS: '1BIlWfOzYLsfkgUp3Pzjmbq85EIONlCFBjf5P7S3o1Bo',
  TECNICOS: '1Dvpvs82Z99mkkJ9pAAHuH9yS4MX77oYZ8D5eH2oaWO8',
  ADMINISTRATIVA: '1G12o1Cos_JQFw6ctKP6duDO6sXf0yYMFmb4xXUoPHgI',

  // 02-DADOS-FILTRADOS (Saídas)
  CONCLUINTES: '18rOfWJ1r1I7GK4ora4FE0tNtwpx_2dmDQhwmpffb-60',
  EXONERADOS: '1SnTB1b6-vERRy3vJ-hqIblCJeD_D-4Ewp0LQvPzkju0',
  NAO_CONCLUINTES: '11Uw2wijVi_u6rr3pUnD0Ba986LMo5wVl3LP-uvW7V1Y',

  // Observações
  OBS_FORMADOR_CURSISTA: '1jWjKbwPmHyQciwWA68YIj78n_EpxYMz1tnT7L4HiRNs',
  OBS_TUTOR_FORMADOR: '1JVg04-VcN6Mlo7f2uaMhct7JFoGVE2_ROMeyn9YzhbI',
  OBS_TECNICOS: '1xGbQkUbaCduQTnuT7KjPNAfGpdHVhefyM-UghzrqXNc',
};

function openById_(id) {
  return SpreadsheetApp.openById(id);
}

function getDadosTargetSpreadsheet_() {
  var idCustom = PropertiesService.getScriptProperties().getProperty('ID_PLANILHA_DADOS_2027');
  return openById_(idCustom ? idCustom.trim() : EP2027_IDS.GESTAO_TURMAS);
}

function readSheetAsObjects_(spreadsheet, sheetNames) {
  var names = Array.isArray(sheetNames) ? sheetNames : [sheetNames];
  var sheet = null;
  for (var n = 0; n < names.length; n++) {
    sheet = spreadsheet.getSheetByName(names[n]);
    if (sheet) break;
  }
  if (!sheet) {
    var sheets = spreadsheet.getSheets();
    sheet = sheets.length > 0 ? sheets[0] : null;
  }
  if (!sheet) return [];

  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  var headers = values[0].map(function (h) {
    return String(h || '').replace(/^\uFEFF/, '').trim();
  });

  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var hasValue = false;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      var key = headers[j];
      if (!key) continue;
      var val = row[j];
      if (val !== '' && val !== null && val !== undefined) hasValue = true;
      obj[key] = val;
    }
    if (hasValue) rows.push(obj);
  }
  return rows;
}

function writeObjectsToSheet_(spreadsheet, sheetName, headers, objects) {
  var sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  } else {
    sheet.clearContents();
  }

  var matrix = [headers];
  for (var i = 0; i < objects.length; i++) {
    var obj = objects[i];
    var row = [];
    for (var j = 0; j < headers.length; j++) {
      var val = obj[headers[j]];
      row.push(val === undefined || val === null ? '' : val);
    }
    matrix.push(row);
  }

  if (matrix.length > 0 && headers.length > 0) {
    sheet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return objects.length;
}

function normalizeDigits_(val) {
  return String(val || '').replace(/\D/g, '');
}

function normalizeCpf_(val) {
  var d = normalizeDigits_(val);
  if (!d) return '';
  return d.length < 11 ? ('00000000000' + d).slice(-11) : d.slice(-11);
}

function normalizeTextKey_(val) {
  return String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

function formatDateBr_(val) {
  if (val === '' || val === null || val === undefined) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'dd/MM/yyyy');
  }
  if (typeof val === 'number' && val > 25000 && val < 70000) {
    var ms = Math.round((val - 25569) * 86400 * 1000);
    var dt = new Date(ms);
    if (!isNaN(dt.getTime())) {
      return Utilities.formatDate(dt, 'UTC', 'dd/MM/yyyy');
    }
  }
  return String(val).trim();
}

function parseDateFlexible_(val) {
  if (!val) return null;
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return val;
  }
  var str = String(val).trim();
  var br = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]));
  var iso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  return null;
}

function pickField_(obj, candidates) {
  if (!obj) return '';
  for (var i = 0; i < candidates.length; i++) {
    var k = candidates[i];
    if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') {
      return obj[k];
    }
  }
  return '';
}

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('⚡ EP 2027 · PIPELINE')
      .addItem('🎛️ Abrir Painel de Atualização (App HTML)', 'abrirPainelAtualizacao2027')
      .addItem('🚀 Executar Pipeline Completo (Geral)', 'executarPipelineCompleto2027')
      .addSeparator()
      .addItem('🔐 Autorizar Acesso às Planilhas', 'autorizarPermissoes2027')
      .addItem('⏰ Agendar Pipeline Diário (06:45)', 'configurarGatilhoPipeline2027')
      .addToUi();
  } catch (e) {
    Logger.log('Aviso onOpen: ' + e.toString());
  }
}

function abrirPainelAtualizacao2027() {
  var html = HtmlService.createHtmlOutputFromFile('PainelAtualizacao')
    .setTitle('Painel de Atualização EP 2027')
    .setWidth(980)
    .setHeight(720);
  SpreadsheetApp.getUi().showModalDialog(html, '⚡ Painel de Atualização — Plataforma EP 2027');
}

function autorizarPermissoes2027() {
  var ss = openById_(EP2027_IDS.GESTAO_TURMAS);
  Logger.log('Acesso autorizado à planilha: ' + ss.getName());
  SpreadsheetApp.getUi().alert('Permissões autorizadas com sucesso para: ' + ss.getName());
}

function configurarGatilhoPipeline2027() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'executarPipelineCompleto2027') {
      ScriptApp.deleteTrigger(t);
    }
  });

  ScriptApp.newTrigger('executarPipelineCompleto2027')
    .timeBased()
    .everyDays(1)
    .atHour(6)
    .nearMinute(45)
    .create();

  SpreadsheetApp.getUi().alert('Gatilho diário configurado para executar às 06:45.');
}
