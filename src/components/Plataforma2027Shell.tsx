'use client';

import { useMemo, useState } from 'react';
import type { Cursista, Turma } from '@/types/estagio';
import { IntencaoVagas2027 } from '@/components/IntencaoVagas2027';

export type CursistaPublico = Omit<Cursista, 'cpf' | 'rg'>;

interface Plataforma2027ShellProps {
  turmas: Turma[];
  cursistas: CursistaPublico[];
  totalFormadoresUnicos?: number;
  atualizadoEm?: string;
  loadError: string | null;
}

type ActiveTab = 'inicio' | 'intencao_vagas_2027' | 'turmas' | 'cursistas';

export function Plataforma2027Shell({
  turmas,
  cursistas,
  totalFormadoresUnicos,
  atualizadoEm,
  loadError,
}: Plataforma2027ShellProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('inicio');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [buscaCursista, setBuscaCursista] = useState('');
  const [filtroTurno, setFiltroTurno] = useState('');

  const totalVagas = useMemo(
    () => turmas.reduce((acc, t) => acc + t.vagas_totais, 0),
    [turmas]
  );
  const vagasOcupadas = useMemo(
    () => turmas.reduce((acc, t) => acc + t.vagas_ocupadas, 0),
    [turmas]
  );
  const vagasDisponiveis = Math.max(0, totalVagas - vagasOcupadas);

  const formadoresUnicos = useMemo(() => {
    if (typeof totalFormadoresUnicos === 'number') {
      return totalFormadoresUnicos;
    }
    const set = new Set<string>();
    turmas.forEach((t) => {
      if (t.email_formador || t.nome_formador) {
        set.add((t.email_formador || t.nome_formador).trim().toLowerCase());
      }
    });
    return set.size;
  }, [turmas, totalFormadoresUnicos]);

  const tutoresUnicos = useMemo(() => {
    const set = new Set<string>();
    turmas.forEach((t) => {
      if (t.email_tutor || t.tutor_responsavel) {
        set.add((t.email_tutor || t.tutor_responsavel).trim().toLowerCase());
      }
    });
    return set.size;
  }, [turmas]);

  const turmasFiltradas = useMemo(() => {
    if (!filtroTurno) return turmas;
    return turmas.filter(
      (t) => t.turno.toLowerCase() === filtroTurno.toLowerCase()
    );
  }, [turmas, filtroTurno]);

  const cursistasFiltrados = useMemo(() => {
    const q = buscaCursista.trim().toLowerCase();
    if (!q) return cursistas.slice(0, 100);
    return cursistas
      .filter(
        (c) =>
          c.nome_cursista.toLowerCase().includes(q) ||
          c.cgm.toLowerCase().includes(q) ||
          c.nre_exe.toLowerCase().includes(q) ||
          c.munic_exe.toLowerCase().includes(q) ||
          c.componente.toLowerCase().includes(q)
      )
      .slice(0, 100);
  }, [cursistas, buscaCursista]);

  return (
    <div className="app-container console-theme">
      {/* CABEÇALHO CONSOLE (MESMO VISUAL 2026 SEED-PR) */}
      <header className="cabecalho-console">
        <div className="cabecalho-conteudo-console">
          <div
            className="identidade-console"
            onClick={() => setActiveTab('inicio')}
            style={{ cursor: 'pointer' }}
            title="Ir para a Página Inicial"
          >
            <button
              type="button"
              className="btn-hamburger-header"
              onClick={(e) => {
                e.stopPropagation();
                setIsSidebarCollapsed((prev) => !prev);
              }}
              title={
                isSidebarCollapsed
                  ? 'Expandir menu lateral'
                  : 'Recolher menu lateral'
              }
              aria-label="Alternar menu lateral"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <img
              src="/brasao_parana.svg"
              alt="Brasão do Paraná"
              style={{ width: '32px', height: 'auto', objectFit: 'contain' }}
            />

            <div className="identidade-titulos">
              <span className="subtitulo-governo">
                SEED-PR · ESTADO DO PARANÁ
              </span>
              <span className="titulo-plataforma">
                ESTÁGIO PROBATÓRIO · 2027
              </span>
            </div>
          </div>

          <div className="acoes-usuario-console">
            <span
              style={{
                background: 'rgba(255, 255, 255, 0.15)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                borderRadius: '999px',
                padding: '0.35rem 0.8rem',
                fontSize: '0.78rem',
                fontWeight: 600,
              }}
            >
              {atualizadoEm
                ? `Sincronizado: ${new Date(atualizadoEm).toLocaleString('pt-BR')}`
                : 'Cache ISR · dados-ep (07h)'}
            </span>
          </div>
        </div>
      </header>

      {/* CORPO PRINCIPAL COM SIDEBAR 2026 */}
      <div className="console-layout-wrapper">
        <aside
          className={`console-sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}
          aria-label="Navegação Lateral"
        >
          <div className="console-sidebar-nav">
            <div
              className="console-nav-group"
              style={{
                marginBottom: '0.4rem',
                paddingBottom: '0.4rem',
                borderBottom: '1px solid #e2e8f0',
              }}
            >
              <button
                type="button"
                className={`console-nav-item ${activeTab === 'inicio' ? 'active' : ''}`}
                onClick={() => setActiveTab('inicio')}
                title="Página Inicial - Central de Ferramentas 2027"
                style={{ fontWeight: 600 }}
              >
                <span className="console-nav-icon">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                </span>
                {!isSidebarCollapsed && (
                  <span className="console-nav-text">Início / Ferramentas</span>
                )}
              </button>
            </div>

            <div className="console-nav-group">
              {!isSidebarCollapsed && (
                <div className="console-nav-label">Ciclo 2027</div>
              )}

              <button
                type="button"
                className={`console-nav-item ${activeTab === 'intencao_vagas_2027' ? 'active' : ''}`}
                onClick={() => setActiveTab('intencao_vagas_2027')}
                title="Intenção de Vagas 2027"
                style={{
                  backgroundColor:
                    activeTab === 'intencao_vagas_2027'
                      ? undefined
                      : 'rgba(0, 152, 74, 0.08)',
                  color:
                    activeTab === 'intencao_vagas_2027' ? undefined : '#007a33',
                  fontWeight: 700,
                }}
              >
                <span className="console-nav-icon">📅</span>
                {!isSidebarCollapsed && (
                  <span className="console-nav-text">
                    Intenção de Vaga 2027
                  </span>
                )}
              </button>

              <button
                type="button"
                className={`console-nav-item ${activeTab === 'turmas' ? 'active' : ''}`}
                onClick={() => setActiveTab('turmas')}
                title="Turmas e Vagas"
              >
                <span className="console-nav-icon">🏫</span>
                {!isSidebarCollapsed && (
                  <span className="console-nav-text">Turmas e Vagas</span>
                )}
              </button>

              <button
                type="button"
                className={`console-nav-item ${activeTab === 'cursistas' ? 'active' : ''}`}
                onClick={() => setActiveTab('cursistas')}
                title="Cursistas Cadastrados"
              >
                <span className="console-nav-icon">👥</span>
                {!isSidebarCollapsed && (
                  <span className="console-nav-text">Cursistas</span>
                )}
              </button>
            </div>
          </div>
        </aside>

        <main className="console-main-content">
          {loadError && (
            <div
              role="alert"
              style={{
                background: '#fffaeb',
                border: '1px solid #fedf89',
                color: '#b54708',
                padding: '0.9rem 1.1rem',
                borderRadius: '10px',
                marginBottom: '1.25rem',
                fontSize: '0.92rem',
              }}
            >
              <strong>Aviso de configuração:</strong> {loadError}
            </div>
          )}

          {activeTab === 'inicio' && (
            <div>
              <div style={{ marginBottom: '1.25rem' }}>
                <h1
                  style={{
                    margin: 0,
                    fontSize: '1.55rem',
                    color: 'var(--color-primary-dark)',
                  }}
                >
                  Central do Estágio Probatório — Planejamento 2027
                </h1>
                <p
                  style={{
                    margin: '0.3rem 0 0',
                    color: 'var(--color-text-muted)',
                    fontSize: '0.95rem',
                  }}
                >
                  Identidade visual 2026 mantida com arquitetura serverless
                  Next.js + Google Apps Script (sem TiDB/SQL).
                </p>
              </div>

              <div className="kpi-grid">
                <div className="kpi-card cursistas">
                  <div className="kpi-info">
                    <span className="kpi-label">Cursistas Cadastrados</span>
                    <span className="kpi-value">{cursistas.length}</span>
                  </div>
                  <div className="kpi-icon-container">👥</div>
                </div>

                <div className="kpi-card total">
                  <div className="kpi-info">
                    <span className="kpi-label">Turmas Ofertadas</span>
                    <span className="kpi-value">{turmas.length}</span>
                  </div>
                  <div className="kpi-icon-container">🏫</div>
                </div>

                <div className="kpi-card concluintes">
                  <div className="kpi-info">
                    <span className="kpi-label">Vagas Disponíveis</span>
                    <span className="kpi-value">{vagasDisponiveis}</span>
                  </div>
                  <div className="kpi-icon-container">✅</div>
                </div>

                <div className="kpi-card formadores">
                  <div className="kpi-info">
                    <span className="kpi-label">Formadores</span>
                    <span className="kpi-value">{formadoresUnicos}</span>
                  </div>
                  <div className="kpi-icon-container">🎓</div>
                </div>

                <div className="kpi-card tutores">
                  <div className="kpi-info">
                    <span className="kpi-label">Tutores</span>
                    <span className="kpi-value">{tutoresUnicos}</span>
                  </div>
                  <div className="kpi-icon-container">🧭</div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '1rem',
                  marginTop: '1.25rem',
                }}
              >
                <div
                  onClick={() => setActiveTab('intencao_vagas_2027')}
                  style={{
                    background: 'rgba(255,255,255,0.92)',
                    border: '1px solid var(--borda)',
                    borderLeft: '5px solid var(--color-accent-green)',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <h3 style={{ margin: '0 0 0.35rem', color: '#002d5c' }}>
                    📅 Intenção de Vagas 2027
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.88rem',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    Solicitação e reserva atômica em tempo real diretamente na
                    Planilha Google institucional.
                  </p>
                </div>

                <div
                  onClick={() => setActiveTab('turmas')}
                  style={{
                    background: 'rgba(255,255,255,0.92)',
                    border: '1px solid var(--borda)',
                    borderLeft: '5px solid var(--color-primary-dark)',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <h3 style={{ margin: '0 0 0.35rem', color: '#002d5c' }}>
                    🏫 Turmas e Formadores
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.88rem',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    Consulte vagas totais, vagas ocupadas, horários, formadores
                    e tutores responsáveis.
                  </p>
                </div>

                <div
                  onClick={() => setActiveTab('cursistas')}
                  style={{
                    background: 'rgba(255,255,255,0.92)',
                    border: '1px solid var(--borda)',
                    borderLeft: '5px solid var(--color-accent-blue)',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <h3 style={{ margin: '0 0 0.35rem', color: '#002d5c' }}>
                    👥 Base de Cursistas
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.88rem',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    Pesquise por nome, CGM, NRE, município ou componente
                    curricular.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'intencao_vagas_2027' && (
            <IntencaoVagas2027 turmas={turmas} />
          )}

          {activeTab === 'turmas' && (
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
                  gap: '1rem',
                  marginBottom: '1rem',
                }}
              >
                <h2 style={{ margin: 0, color: '#002d5c' }}>
                  🏫 Turmas e Vagas 2027 ({turmasFiltradas.length})
                </h2>
                <select
                  value={filtroTurno}
                  onChange={(e) => setFiltroTurno(e.target.value)}
                  style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                  }}
                >
                  <option value="">Todos os turnos</option>
                  <option value="MANHÃ">Manhã</option>
                  <option value="TARDE">Tarde</option>
                  <option value="NOITE">Noite</option>
                </select>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '0.88rem',
                  }}
                >
                  <thead>
                    <tr style={{ background: '#002d5c', color: '#fff' }}>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Turma
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Componente
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Dia / Horário
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Formador
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Tutor
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Ocupação
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {turmasFiltradas.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          style={{ padding: '1rem', textAlign: 'center' }}
                        >
                          Nenhuma turma encontrada.
                        </td>
                      </tr>
                    ) : (
                      turmasFiltradas.map((t) => (
                        <tr
                          key={t.id_classroom}
                          style={{ borderBottom: '1px solid #e2e8f0' }}
                        >
                          <td style={{ padding: '0.68rem 0.8rem', fontWeight: 700 }}>
                            {t.turmas}
                          </td>
                          <td style={{ padding: '0.68rem 0.8rem' }}>
                            {t.componente_turma_suprida}
                          </td>
                          <td style={{ padding: '0.68rem 0.8rem' }}>
                            {t.dia_da_semana} • {t.horario_inicial}-
                            {t.horario_fim} ({t.turno})
                          </td>
                          <td style={{ padding: '0.68rem 0.8rem' }}>
                            {t.nome_formador}
                          </td>
                          <td style={{ padding: '0.68rem 0.8rem' }}>
                            {t.tutor_responsavel}
                          </td>
                          <td style={{ padding: '0.68rem 0.8rem', fontWeight: 700 }}>
                            {t.vagas_ocupadas}/{t.vagas_totais}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'cursistas' && (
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
                  gap: '1rem',
                  marginBottom: '1rem',
                }}
              >
                <h2 style={{ margin: 0, color: '#002d5c' }}>
                  👥 Cursistas ({cursistas.length})
                </h2>
                <input
                  type="text"
                  placeholder="Filtrar por nome, CGM, NRE, município..."
                  value={buscaCursista}
                  onChange={(e) => setBuscaCursista(e.target.value)}
                  style={{
                    padding: '0.55rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    minWidth: '280px',
                    background: '#fff',
                  }}
                />
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '0.88rem',
                  }}
                >
                  <thead>
                    <tr style={{ background: '#002d5c', color: '#fff' }}>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Nome
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        CGM
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        NRE / Município
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Componente
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Chamamento
                      </th>
                      <th style={{ textAlign: 'left', padding: '0.7rem 0.8rem' }}>
                        Observações
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {cursistasFiltrados.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          style={{ padding: '1rem', textAlign: 'center' }}
                        >
                          Nenhum cursista encontrado.
                        </td>
                      </tr>
                    ) : (
                      cursistasFiltrados.map((c) => (
                        <tr
                          key={`${c.cgm}-${c.email}`}
                          style={{ borderBottom: '1px solid #e2e8f0' }}
                        >
                          <td style={{ padding: '0.68rem 0.8rem', fontWeight: 700 }}>
                            {c.nome_cursista}
                          </td>
                          <td style={{ padding: '0.68rem 0.8rem' }}>{c.cgm}</td>
                          <td style={{ padding: '0.68rem 0.8rem' }}>
                            {c.nre_exe} / {c.munic_exe}
                          </td>
                          <td style={{ padding: '0.68rem 0.8rem' }}>
                            {c.componente}
                          </td>
                          <td style={{ padding: '0.68rem 0.8rem' }}>
                            {c.chamamento}
                          </td>
                          <td style={{ padding: '0.68rem 0.8rem' }}>
                            {c.observacoes_cursista || '0'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
