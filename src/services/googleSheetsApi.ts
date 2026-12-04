import 'server-only';

import type {
  DadosGeraisResponse,
  ReservaVagaRequest,
  ReservaVagaResponse,
  Turma,
  Cursista,
} from '@/types/estagio';

export const DADOS_EP_CACHE_TAG = 'dados-ep';
const DEFAULT_REVALIDATE_SECONDS = 3600;

function getGoogleScriptConfig(): { url: string; token: string } {
  const url = process.env.GOOGLE_SCRIPT_URL?.trim();
  const token = process.env.GOOGLE_SCRIPT_TOKEN?.trim();

  if (!url || !token) {
    throw new Error(
      'Variáveis de ambiente GOOGLE_SCRIPT_URL e GOOGLE_SCRIPT_TOKEN são obrigatórias no servidor.'
    );
  }

  return { url, token };
}

function normalizeTurma(raw: Record<string, unknown>): Turma {
  return {
    id_classroom: String(raw.id_classroom ?? ''),
    turmas: String(raw.turmas ?? ''),
    link: String(raw.link ?? ''),
    dia_da_semana: String(raw.dia_da_semana ?? ''),
    horario_inicial: String(raw.horario_inicial ?? ''),
    horario_fim: String(raw.horario_fim ?? ''),
    turno: String(raw.turno ?? ''),
    componente_turma_suprida: String(raw.componente_turma_suprida ?? ''),
    vagas_totais: Number(raw.vagas_totais ?? 0),
    vagas_ocupadas: Number(raw.vagas_ocupadas ?? 0),
    nome_formador: String(raw.nome_formador ?? ''),
    email_formador: String(raw.email_formador ?? ''),
    tutor_responsavel: String(raw.tutor_responsavel ?? ''),
    email_tutor: String(raw.email_tutor ?? ''),
  };
}

function normalizeCursista(raw: Record<string, unknown>): Cursista {
  return {
    nome_cursista: String(raw.nome_cursista ?? ''),
    periodo_ini: String(raw.periodo_ini ?? ''),
    cpf: String(raw.cpf ?? ''),
    rg: String(raw.rg ?? ''),
    cgm: String(raw.cgm ?? ''),
    email: String(raw.email ?? ''),
    telefone_cursista: String(raw.telefone_cursista ?? ''),
    chamamento: String(raw.chamamento ?? ''),
    nre_exe: String(raw.nre_exe ?? ''),
    munic_exe: String(raw.munic_exe ?? ''),
    modalidade: String(raw.modalidade ?? ''),
    componente: String(raw.componente ?? ''),
    ano_formativo: String(raw.ano_formativo ?? ''),
    observacoes_cursista: String(raw.observacoes_cursista ?? ''),
  };
}

/**
 * Busca turmas e cursistas do Google Apps Script usando ISR + tag 'dados-ep'.
 * Executado exclusivamente no servidor Next.js.
 */
export async function getDadosGerais(): Promise<DadosGeraisResponse> {
  const { url, token } = getGoogleScriptConfig();

  const endpoint = new URL(url);
  endpoint.searchParams.set('action', 'LISTAR_DADOS');
  endpoint.searchParams.set('token', token);

  const response = await fetch(endpoint.toString(), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    next: {
      tags: [DADOS_EP_CACHE_TAG],
      revalidate: DEFAULT_REVALIDATE_SECONDS,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Falha ao consultar Google Apps Script (${response.status} ${response.statusText}).`
    );
  }

  const data = (await response.json()) as {
    cursistas?: Record<string, unknown>[];
    turmas?: Record<string, unknown>[];
    totalFormadoresUnicos?: number;
    atualizadoEm?: string;
    error?: string;
  };

  if (data.error) {
    throw new Error(`Erro retornado pelo Google Apps Script: ${data.error}`);
  }

  return {
    cursistas: Array.isArray(data.cursistas)
      ? data.cursistas.map(normalizeCursista)
      : [],
    turmas: Array.isArray(data.turmas) ? data.turmas.map(normalizeTurma) : [],
    totalFormadoresUnicos:
      typeof data.totalFormadoresUnicos === 'number'
        ? data.totalFormadoresUnicos
        : undefined,
    atualizadoEm: data.atualizadoEm,
  };
}

/**
 * Envia intenção/reserva de vaga sem cache (concorrência crítica).
 * O Apps Script deve usar LockService para garantir atomicidade.
 */
export async function reservarVaga(
  payload: ReservaVagaRequest
): Promise<ReservaVagaResponse> {
  const { url, token } = getGoogleScriptConfig();

  const response = await fetch(url, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      action: 'RESERVAR_VAGA',
      token,
      cpf: payload.cpf.replace(/\D/g, ''),
      cgm: payload.cgm.trim(),
      nome: payload.nome.trim(),
      idTurma: payload.idTurma.trim(),
    }),
  });

  if (!response.ok) {
    return {
      status: 'ERRO',
      message: `Falha de comunicação com o servidor (${response.status}).`,
    };
  }

  const result = (await response.json()) as Partial<ReservaVagaResponse>;

  const validStatuses = new Set([
    'SUCESSO',
    'LOTADA',
    'DUPLICADO',
    'NAO_AUTORIZADO',
    'ERRO',
  ]);

  const status =
    result.status && validStatuses.has(result.status) ? result.status : 'ERRO';

  return {
    status,
    message: result.message,
    idTurma: result.idTurma,
    vagas_ocupadas:
      typeof result.vagas_ocupadas === 'number'
        ? result.vagas_ocupadas
        : undefined,
    vagas_totais:
      typeof result.vagas_totais === 'number' ? result.vagas_totais : undefined,
  };
}
