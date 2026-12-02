import { normalizeNameCanonical } from './observacoes2024Service';

let freqCache = null;
let freqPromise = null;

/**
 * Carrega /frequencia_cursistas.json sob demanda com cache em memória.
 */
export async function carregarFrequencias() {
  if (freqCache) return freqCache;
  if (freqPromise) return freqPromise;

  freqPromise = (async () => {
    try {
      const res = await fetch('/frequencia_cursistas.json');
      if (!res.ok) return [];
      const data = await res.json();
      freqCache = Array.isArray(data) ? data : [];
      return freqCache;
    } catch (e) {
      console.warn('[FrequenciaService] Erro ao carregar frequências:', e);
      return [];
    } finally {
      freqPromise = null;
    }
  })();

  return freqPromise;
}

/**
 * Resolve os dados de frequência para um cursista específico,
 * considerando CGM, e-mail, nome e desambiguando múltiplas turmas pelo código/letra da turma e formador.
 * Retorna { presencaPct, presencaStr, meetPresente, turmaBi } ou null.
 */
export async function getFrequenciaPorCursista(cursista, turmaInfo = null) {
  if (!cursista) return null;
  const lista = await carregarFrequencias();
  if (!lista.length) return null;

  const cgm = String(cursista.cgm || '').replace(/\D/g, '');
  const email = (cursista.email || cursista['e-mail'] || cursista.email_cursista || '').trim().toLowerCase();
  const nomeCanon = normalizeNameCanonical(cursista.nome_cursista || cursista.nome || '');

  const candidatos = lista.filter(f => {
    if (cgm && f.c && f.c === cgm) return true;
    if (email && f.e && f.e === email) return true;
    if (nomeCanon && f.nk && normalizeNameCanonical(f.nk) === nomeCanon) return true;
    return false;
  });

  if (candidatos.length === 0) return null;

  let escolhido = candidatos[0];
  if (candidatos.length > 1) {
    const turmaStr = String(turmaInfo?.turma || cursista.turmas || cursista.turma || '').toUpperCase();
    const formadorStr = normalizeNameCanonical(turmaInfo?.formador || cursista.nome_formador || cursista.formador || '');

    const matchTurma = candidatos.find(f => {
      if (f.tl && new RegExp(`\\b${f.tl}\\b`).test(turmaStr)) return true;
      if (f.f && formadorStr && f.f === formadorStr) return true;
      return false;
    });
    if (matchTurma) escolhido = matchTurma;
  }

  return {
    presencaPct: escolhido.p,
    presencaStr: escolhido.ps || (escolhido.p !== null ? `${escolhido.p.toFixed(1).replace('.', ',')}%` : '—'),
    meetPresente: Boolean(escolhido.m),
    turmaBi: escolhido.t || ''
  };
}
