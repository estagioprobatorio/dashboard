/**
 * 12_WebAppAPI.gs
 * Endpoints Web App (doGet / doPost), Painel HTML e Revalidação Vercel.
 */

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getExpectedToken_() {
  return PropertiesService.getScriptProperties().getProperty('GOOGLE_SCRIPT_TOKEN') || '';
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || '';

  if (action === 'LISTAR_DADOS') {
    var expected = getExpectedToken_();
    if (!expected) {
      return jsonResponse_({
        error: 'CONFIG_TOKEN_AUSENTE',
        message: 'Configure GOOGLE_SCRIPT_TOKEN nas Propriedades do Script.',
      });
    }
    var token = (e && e.parameter && e.parameter.token) || '';
    if (!token || token !== expected) {
      return jsonResponse_({ error: 'NAO_AUTORIZADO' });
    }

    return jsonResponse_(consolidarDadosEmMemoria2027());
  }

  return HtmlService.createHtmlOutputFromFile('PainelAtualizacao')
    .setTitle('Painel de Atualização — Plataforma EP 2027')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return jsonResponse_({
      status: 'ERRO',
      message: 'Servidor ocupado. Tente novamente em alguns segundos.',
    });
  }

  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!body.token || body.token !== getExpectedToken_()) {
      return jsonResponse_({ status: 'NAO_AUTORIZADO', message: 'Token inválido.' });
    }

    if (body.action !== 'RESERVAR_VAGA') {
      return jsonResponse_({ status: 'ERRO', message: 'Ação não suportada.' });
    }

    var cpf = normalizeCpf_(body.cpf);
    var cgm = normalizeDigits_(body.cgm);
    var nome = String(body.nome || '').trim();
    var idTurma = String(body.idTurma || '').trim();

    if (cpf.length !== 11 || !cgm || !nome || !idTurma) {
      return jsonResponse_({ status: 'ERRO', message: 'Dados obrigatórios incompletos.' });
    }

    var dados = consolidarDadosEmMemoria2027();
    var autorizado = dados.cursistas.some(function (c) {
      return normalizeCpf_(c.cpf) === cpf && normalizeDigits_(c.cgm) === cgm;
    });

    if (!autorizado) {
      return jsonResponse_({
        status: 'NAO_AUTORIZADO',
        message: 'CPF e CGM não encontrados na base de cursistas elegíveis.',
      });
    }

    var ssReservas = getReservasSpreadsheet_();
    var reservasSheet = ssReservas.getSheetByName('Reservas2027') || ssReservas.insertSheet('Reservas2027');
    var reservas = readSheetAsObjects_(ssReservas, ['Reservas2027']);
    var duplicado = reservas.some(function (r) {
      return normalizeCpf_(r.cpf) === cpf || normalizeDigits_(r.cgm) === cgm;
    });

    if (duplicado) {
      return jsonResponse_({
        status: 'DUPLICADO',
        message: 'Já existe uma reserva registrada para este CPF ou CGM.',
      });
    }

    var turmaAlvo = null;
    for (var i = 0; i < dados.turmas.length; i++) {
      if (String(dados.turmas[i].id_classroom).trim() === idTurma) {
        turmaAlvo = dados.turmas[i];
        break;
      }
    }

    if (!turmaAlvo) {
      return jsonResponse_({ status: 'ERRO', message: 'Turma não encontrada.' });
    }

    if (turmaAlvo.vagas_ocupadas >= turmaAlvo.vagas_totais) {
      return jsonResponse_({
        status: 'LOTADA',
        idTurma: idTurma,
        vagas_totais: turmaAlvo.vagas_totais,
        vagas_ocupadas: turmaAlvo.vagas_ocupadas,
        message: 'A turma selecionada já atingiu o limite de vagas.',
      });
    }

    if (reservasSheet.getLastRow() === 0) {
      reservasSheet.appendRow(['timestamp', 'cpf', 'cgm', 'nome', 'id_classroom']);
    }
    reservasSheet.appendRow([new Date().toISOString(), cpf, cgm, nome, idTurma]);

    return jsonResponse_({
      status: 'SUCESSO',
      idTurma: idTurma,
      vagas_totais: turmaAlvo.vagas_totais,
      vagas_ocupadas: turmaAlvo.vagas_ocupadas + 1,
      message: 'Vaga reservada com sucesso.',
    });
  } catch (err) {
    return jsonResponse_({ status: 'ERRO', message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function notificarRevalidacaoVercel7h() {
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty('VERCEL_REVALIDATE_URL');
  var token = props.getProperty('REVALIDATE_TOKEN') || getExpectedToken_();
  if (!url || !token) return;

  UrlFetchApp.fetch(url, {
    method: 'post',
    headers: { Authorization: 'Bearer ' + token },
  });
}
