export interface Cursista {
  nome_cursista: string;
  periodo_ini: string;
  cpf: string;
  rg: string;
  cgm: string;
  email: string;
  telefone_cursista: string;
  chamamento: string;
  nre_exe: string;
  munic_exe: string;
  modalidade: string;
  componente: string;
  ano_formativo: string;
  observacoes_cursista: string;
}

export interface Turma {
  id_classroom: string;
  turmas: string;
  link: string;
  dia_da_semana: string;
  horario_inicial: string;
  horario_fim: string;
  turno: string;
  componente_turma_suprida: string;
  vagas_totais: number;
  vagas_ocupadas: number;
  nome_formador: string;
  email_formador: string;
  tutor_responsavel: string;
  email_tutor: string;
}

export type ReservaVagaStatus =
  | 'SUCESSO'
  | 'LOTADA'
  | 'DUPLICADO'
  | 'NAO_AUTORIZADO'
  | 'ERRO';

export interface ReservaVagaRequest {
  cpf: string;
  cgm: string;
  nome: string;
  idTurma: string;
}

export interface ReservaVagaResponse {
  status: ReservaVagaStatus;
  message?: string;
  idTurma?: string;
  vagas_ocupadas?: number;
  vagas_totais?: number;
}

export interface DadosGeraisResponse {
  cursistas: Cursista[];
  turmas: Turma[];
  totalFormadoresUnicos?: number;
  atualizadoEm?: string;
}
