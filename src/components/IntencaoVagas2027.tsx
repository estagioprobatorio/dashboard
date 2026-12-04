'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { reservarVagaAction } from '@/app/actions/vagasActions';
import type { ReservaVagaResponse, Turma } from '@/types/estagio';

interface IntencaoVagas2027Props {
  turmas: Turma[];
}

const FEEDBACK_CONFIG: Record<
  ReservaVagaResponse['status'],
  { bg: string; border: string; color: string; defaultMessage: string }
> = {
  SUCESSO: {
    bg: '#ecfdf3',
    border: '#abefc6',
    color: '#067647',
    defaultMessage: 'Reserva confirmada com sucesso! As vagas foram atualizadas.',
  },
  LOTADA: {
    bg: '#fffaeb',
    border: '#fedf89',
    color: '#b54708',
    defaultMessage:
      'Esta turma acabou de atingir o limite de vagas. Escolha outra turma disponível.',
  },
  DUPLICADO: {
    bg: '#fffaeb',
    border: '#fedf89',
    color: '#b54708',
    defaultMessage:
      'Já existe uma intenção/reserva registrada para este CPF ou CGM.',
  },
  NAO_AUTORIZADO: {
    bg: '#fef3f2',
    border: '#fecdca',
    color: '#b42318',
    defaultMessage:
      'Cursista não localizado ou não autorizado para esta etapa de matrícula.',
  },
  ERRO: {
    bg: '#fef3f2',
    border: '#fecdca',
    color: '#b42318',
    defaultMessage:
      'Não foi possível concluir a reserva. Verifique os dados e tente novamente.',
  },
};

export function IntencaoVagas2027({ turmas }: IntencaoVagas2027Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [cpf, setCpf] = useState('');
  const [cgm, setCgm] = useState('');
  const [nome, setNome] = useState('');
  const [idTurma, setIdTurma] = useState('');
  const [feedback, setFeedback] = useState<ReservaVagaResponse | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    setFeedback(null);

    startTransition(async () => {
      const result = await reservarVagaAction({
        cpf,
        cgm,
        nome,
        idTurma,
      });

      setFeedback(result);

      if (result.status === 'SUCESSO' || result.status === 'LOTADA') {
        router.refresh();
      }
    });
  }

  const feedbackStyle = feedback ? FEEDBACK_CONFIG[feedback.status] : null;

  return (
    <div
      style={{
        background: 'rgba(255, 255, 255, 0.94)',
        border: '1px solid var(--borda)',
        borderRadius: '14px',
        padding: '1.5rem',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '1rem',
          paddingBottom: '0.75rem',
          borderBottom: '2px solid #e2e8f0',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1.25rem',
              color: 'var(--color-primary-dark)',
            }}
          >
            📅 Intenção de Vagas 2027
          </h2>
          <p
            style={{
              margin: '0.25rem 0 0',
              fontSize: '0.88rem',
              color: 'var(--color-text-muted)',
            }}
          >
            O envio é processado em tempo real no servidor sem cache para evitar
            concorrência na última vaga.
          </p>
        </div>
        <span
          style={{
            padding: '0.35rem 0.75rem',
            borderRadius: '999px',
            background: 'rgba(16, 155, 25, 0.1)',
            color: '#007a33',
            fontSize: '0.78rem',
            fontWeight: 700,
          }}
        >
          Lock Atômico Ativo
        </span>
      </div>

      {feedback && feedbackStyle && (
        <div
          role="alert"
          style={{
            padding: '0.9rem 1rem',
            borderRadius: '10px',
            backgroundColor: feedbackStyle.bg,
            border: `1px solid ${feedbackStyle.border}`,
            color: feedbackStyle.color,
            marginBottom: '1rem',
            fontSize: '0.92rem',
          }}
        >
          <strong>{feedback.status}:</strong>{' '}
          {feedback.message || feedbackStyle.defaultMessage}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
            marginBottom: '1.15rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label
              htmlFor="cpf"
              style={{ fontSize: '0.84rem', fontWeight: 700, color: '#002d5c' }}
            >
              CPF
            </label>
            <input
              id="cpf"
              name="cpf"
              type="text"
              inputMode="numeric"
              placeholder="Somente números (11 dígitos)"
              value={cpf}
              onChange={(e) => setCpf(e.target.value)}
              disabled={isPending}
              required
              style={{
                padding: '0.62rem 0.75rem',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                background: '#fff',
                fontSize: '0.92rem',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label
              htmlFor="cgm"
              style={{ fontSize: '0.84rem', fontWeight: 700, color: '#002d5c' }}
            >
              CGM
            </label>
            <input
              id="cgm"
              name="cgm"
              type="text"
              placeholder="Ex.: 7770627448"
              value={cgm}
              onChange={(e) => setCgm(e.target.value)}
              disabled={isPending}
              required
              style={{
                padding: '0.62rem 0.75rem',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                background: '#fff',
                fontSize: '0.92rem',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label
              htmlFor="nome"
              style={{ fontSize: '0.84rem', fontWeight: 700, color: '#002d5c' }}
            >
              Nome completo
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              placeholder="Nome conforme cadastro SEED"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              disabled={isPending}
              required
              style={{
                padding: '0.62rem 0.75rem',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                background: '#fff',
                fontSize: '0.92rem',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label
              htmlFor="idTurma"
              style={{ fontSize: '0.84rem', fontWeight: 700, color: '#002d5c' }}
            >
              Turma
            </label>
            <select
              id="idTurma"
              name="idTurma"
              value={idTurma}
              onChange={(e) => setIdTurma(e.target.value)}
              disabled={isPending}
              required
              style={{
                padding: '0.62rem 0.75rem',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                background: '#fff',
                fontSize: '0.92rem',
              }}
            >
              <option value="">Selecione uma turma...</option>
              {turmas.map((turma) => {
                const disponiveis = Math.max(
                  0,
                  turma.vagas_totais - turma.vagas_ocupadas
                );
                const lotada = disponiveis === 0;
                return (
                  <option
                    key={turma.id_classroom}
                    value={turma.id_classroom}
                    disabled={lotada}
                  >
                    {turma.turmas} ({turma.componente_turma_suprida} •{' '}
                    {turma.dia_da_semana} {turma.horario_inicial}-
                    {turma.horario_fim}) —{' '}
                    {lotada ? 'LOTADA' : `${disponiveis} vagas`}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={isPending}
          style={{
            background: 'var(--color-accent-green)',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            padding: '0.72rem 1.35rem',
            fontWeight: 700,
            cursor: isPending ? 'not-allowed' : 'pointer',
            opacity: isPending ? 0.65 : 1,
          }}
        >
          {isPending ? 'Registrando reserva...' : 'Confirmar intenção de vaga'}
        </button>
      </form>

      <div style={{ overflowX: 'auto', marginTop: '1.5rem' }}>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '0.88rem',
          }}
        >
          <thead>
            <tr style={{ background: '#002d5c', color: '#fff' }}>
              <th style={{ textAlign: 'left', padding: '0.72rem 0.85rem' }}>
                Turma
              </th>
              <th style={{ textAlign: 'left', padding: '0.72rem 0.85rem' }}>
                Componente
              </th>
              <th style={{ textAlign: 'left', padding: '0.72rem 0.85rem' }}>
                Dia / Horário
              </th>
              <th style={{ textAlign: 'left', padding: '0.72rem 0.85rem' }}>
                Turno
              </th>
              <th style={{ textAlign: 'left', padding: '0.72rem 0.85rem' }}>
                Formador
              </th>
              <th style={{ textAlign: 'left', padding: '0.72rem 0.85rem' }}>
                Vagas
              </th>
            </tr>
          </thead>
          <tbody>
            {turmas.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  style={{
                    padding: '1rem',
                    color: 'var(--color-text-muted)',
                    textAlign: 'center',
                  }}
                >
                  Nenhuma turma carregada no momento.
                </td>
              </tr>
            ) : (
              turmas.map((turma) => {
                const disponiveis = Math.max(
                  0,
                  turma.vagas_totais - turma.vagas_ocupadas
                );
                return (
                  <tr
                    key={turma.id_classroom}
                    style={{ borderBottom: '1px solid #e2e8f0' }}
                  >
                    <td style={{ padding: '0.7rem 0.85rem', fontWeight: 700 }}>
                      {turma.turmas}
                    </td>
                    <td style={{ padding: '0.7rem 0.85rem' }}>
                      {turma.componente_turma_suprida}
                    </td>
                    <td style={{ padding: '0.7rem 0.85rem' }}>
                      {turma.dia_da_semana} • {turma.horario_inicial} às{' '}
                      {turma.horario_fim}
                    </td>
                    <td style={{ padding: '0.7rem 0.85rem' }}>{turma.turno}</td>
                    <td style={{ padding: '0.7rem 0.85rem' }}>
                      {turma.nome_formador}
                    </td>
                    <td style={{ padding: '0.7rem 0.85rem', fontWeight: 700 }}>
                      {disponiveis > 0 ? (
                        <span style={{ color: '#067647' }}>
                          {disponiveis}/{turma.vagas_totais} livres
                        </span>
                      ) : (
                        <span style={{ color: '#b42318' }}>
                          Lotada ({turma.vagas_ocupadas}/{turma.vagas_totais})
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
