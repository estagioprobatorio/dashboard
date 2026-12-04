/**
 * 02_Tutores.gs
 * Planilha TUTORES:
 * - Aba TUTORES: entrada manual (NÃO sobrescreve; apenas lê para cruzamento).
 * - Aba FORMADOR-TUTOR:
 *   Col A: cpf-formador | Col B: nome-formador | Col C: area-formador | Col D: cpf-tutor | Col E: area-tutor
 */

function atualizarPlanilhaTutores2027() {
  var master = openById_(EP2027_IDS.GESTAO_TURMAS);
  var ssTutores = openById_(EP2027_IDS.TUTORES);
  var ssFormadores = openById_(EP2027_IDS.FORMADORES);

  var tutoresManuais = readSheetAsObjects_(ssTutores, ['TUTORES']);
  var formadorTutorAtual = readSheetAsObjects_(ssTutores, ['FORMADOR-TUTOR']);
  var formadores = readSheetAsObjects_(ssFormadores, ['FORMADORES']);
  var dist = readSheetAsObjects_(master, ['Distribuição formador por tutor']);

  // Mapa de tutores manuais por nome e CPF
  var tutorByNome = {};
  var tutorByCpf = {};
  tutoresManuais.forEach(function (t) {
    var cpfT = normalizeCpf_(pickField_(t, ['cpf', 'CPF']));
    var nomeT = normalizeTextKey_(pickField_(t, ['tutores', 'nome', 'nome_tutor']));
    if (cpfT) tutorByCpf[cpfT] = t;
    if (nomeT) tutorByNome[nomeT] = t;
  });

  // Preserva vínculos já preenchidos manualmente em FORMADOR-TUTOR
  var existenteByFormadorCpf = {};
  var existenteByFormadorNome = {};
  formadorTutorAtual.forEach(function (ft) {
    var cpfF = normalizeCpf_(pickField_(ft, ['cpf-formador', 'cpf_formador']));
    var nomeF = normalizeTextKey_(pickField_(ft, ['nome-formador', 'nome_formador']));
    if (cpfF) existenteByFormadorCpf[cpfF] = ft;
    if (nomeF) existenteByFormadorNome[nomeF] = ft;
  });

  // Mapa auxiliar da distribuição antiga
  var distByFormadorCpf = {};
  var distByFormadorNome = {};
  dist.forEach(function (d) {
    var cpfF = normalizeCpf_(pickField_(d, ['cpf_formador']));
    var nomeF = normalizeTextKey_(pickField_(d, ['nome_formador']));
    if (cpfF) distByFormadorCpf[cpfF] = d;
    if (nomeF) distByFormadorNome[nomeF] = d;
  });

  var headers = ['cpf-formador', 'nome-formador', 'area-formador', 'cpf-tutor', 'area-tutor'];
  var seen = {};
  var rows = [];

  var baseFormadores = formadores.length > 0 ? formadores : dist;
  baseFormadores.forEach(function (f) {
    var cpfF = normalizeCpf_(pickField_(f, ['cpf_formador', 'cpf-formador', 'cpf', 'CPF']));
    var nomeF = String(pickField_(f, ['nome_formador', 'nome-formador', 'nome', 'Nome'])).trim();
    if (!cpfF && !nomeF) return;

    var key = cpfF || normalizeTextKey_(nomeF);
    if (seen[key]) return;
    seen[key] = true;

    var prev = (cpfF && existenteByFormadorCpf[cpfF]) || existenteByFormadorNome[normalizeTextKey_(nomeF)] || {};
    var dRef = (cpfF && distByFormadorCpf[cpfF]) || distByFormadorNome[normalizeTextKey_(nomeF)] || {};

    var nomeTutorRef = String(pickField_(f, ['tutor']) || pickField_(dRef, ['tutor_responsavel'])).trim();
    var tutorMatch = tutorByNome[normalizeTextKey_(nomeTutorRef)] || {};

    var cpfTutor =
      normalizeCpf_(pickField_(prev, ['cpf-tutor'])) ||
      normalizeCpf_(pickField_(dRef, ['cpf_tutor'])) ||
      normalizeCpf_(pickField_(tutorMatch, ['cpf', 'CPF']));

    var areaFormador = String(
      pickField_(prev, ['area-formador']) ||
      pickField_(f, ['area-conhecimento', 'componente_turma']) ||
      pickField_(dRef, ['modalidade', 'componente'])
    ).trim();

    var areaTutor = String(
      pickField_(prev, ['area-tutor']) ||
      pickField_(dRef, ['modalidade'])
    ).trim();

    rows.push({
      'cpf-formador': cpfF,
      'nome-formador': nomeF,
      'area-formador': areaFormador,
      'cpf-tutor': cpfTutor,
      'area-tutor': areaTutor,
    });
  });

  return writeObjectsToSheet_(ssTutores, 'FORMADOR-TUTOR', headers, rows);
}
