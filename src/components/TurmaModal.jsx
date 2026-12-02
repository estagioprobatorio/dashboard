import React, { useState, useMemo, useEffect } from 'react';
import { exportToCSV, printReportPDF } from '../utils/exportUtils';
import ObservacaoModalDetalhes from './ObservacaoModalDetalhes';
import DossieCursistaModal from './DossieCursistaModal';
import observacoesFallback from '../observacoes_fallback.json';
import { normalizeString } from '../utils/aiPedagogicalService';
import { getFormadorEmail } from '../utils/formadoresUtils';
import { carregarFrequencias, resolverFrequenciaNaLista } from '../utils/frequenciaService';

export default function TurmaModal({ turmaName, data, onClose, observacoes = null, onSaveObservacao = null }) {
  const [cursistaSearch, setCursistaSearch] = useState('');
  const [selectedObs, setSelectedObs] = useState(null);
  const [selectedCursistaDossie, setSelectedCursistaDossie] = useState(null);
  const [freqLista, setFreqLista] = useState([]);

  useEffect(() => {
    carregarFrequencias().then(setFreqLista).catch(() => {});
  }, []);

  const turmaInfo = useMemo(() => {
    if (!turmaName || !data) return null;
    const turmaKey = String(turmaName).trim();
    const matching = data.filter(item => {
      const t = item.turmas || item.turma || '';
      return String(t).trim().toLowerCase() === turmaKey.toLowerCase();
    });
    if (matching.length === 0) return null;

    const first = matching[0];
    const fullTurmaName = first.turmas || first.turma || turmaKey;
    
    // Agrupar cursistas únicos por CGM ou Nome
    const cursistasMap = new Map();
    matching.forEach(item => {
      const cgmKey = item.cgm ? String(item.cgm).trim() : (item.nome_cursista ? String(item.nome_cursista).trim() : Math.random().toString());
      if (!cursistasMap.has(cgmKey)) {
        cursistasMap.set(cgmKey, {
          nome: item.nome_cursista || 'NÃO INFORMADO',
          email: item['e-mail'] || item.email || item.email_cursista || '',
          cgm: item.cgm || '',
          rg: item.rg || '',
          municipios: item.munic_exe || item.municipios || '',
          telefone: item.telefone_cursista || '',
          ano_formativo: item.ano_formativo || first.ano_formativo || '',
          componente: item.componente || first.componente || first.componente_conc || '',
          turma: fullTurmaName
        });
      }
    });

    return {
      turma: fullTurmaName,
      anoFormativo: first.ano_formativo || 'Não informado',
      componente: first.componente || first.componente_conc || 'Não informado',
      modalidade: first.modalidade || '',
      turno: first.turno || '',
      diaSemana: first.dia_da_semana || '',
      horarioInicial: (() => {
        const h = first.horario_inicial;
        if (!h) return '';
        const s = String(h).trim();
        if (s.includes('1899') || s.includes('1900')) {
          const m = s.match(/(\d{1,2}:\d{2})/);
          return m ? m[1] : '';
        }
        return s.includes('/') ? '' : s;
      })(),
      horarioFim: (() => {
        const h = first.horario_fim;
        if (!h) return '';
        const s = String(h).trim();
        if (s.includes('1899') || s.includes('1900')) {
          const m = s.match(/(\d{1,2}:\d{2})/);
          return m ? m[1] : '';
        }
        return s.includes('/') ? '' : s;
      })(),
      formador: first.nome_formador || 'SEM FORMADOR',
      emailFormador: getFormadorEmail(first, data, observacoes),
      tutor: first.tutor_responsavel || 'Não Atribuído',
      emailTutor: first.email_tutor || '',
      nreTutor: first.nre_tutor || '',
      linkClassroom: first.link || first['Link Classroom'] || first.link_classroom || '',
      cursistas: Array.from(cursistasMap.values()).sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }))
    };
  }, [turmaName, data]);

  if (!turmaInfo) return null;

  const filteredCursistas = turmaInfo.cursistas.filter(c => {
    if (!cursistaSearch) return true;
    const q = cursistaSearch.toLowerCase();
    return (
      (c.nome || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      String(c.cgm || '').includes(q)
    );
  }).sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));

  const modalColumns = [
    { label: '#', accessor: (r, idx) => (typeof idx === 'number' && !isNaN(idx) ? idx + 1 : 1), align: 'center' },
    { label: 'Nome do Cursista', accessor: r => r.nome || '-' },
    { label: 'E-mail', accessor: r => r.email || '-' },
    { label: 'CGM', accessor: r => r.cgm || '-' },
    { label: 'Município', accessor: r => r.municipios || '-' }
  ];

  const handlePrintPDF = () => {
    if (!turmaInfo) return;
    const filterInfo = cursistaSearch ? `Filtro de busca: "${cursistaSearch}"` : 'Todos os cursistas da turma';
    const subtitleText = `Componente: ${turmaInfo.componente} | Formador: ${turmaInfo.formador} | Tutor: ${turmaInfo.tutor} | NRE: ${turmaInfo.nreTutor || '-'}`;

    printReportPDF({
      title: `Lista de Cursistas - Turma ${turmaInfo.turma}`,
      subtitle: subtitleText,
      columns: modalColumns,
      data: filteredCursistas,
      filterSummary: filterInfo
    });
  };

  const handleExportCSV = () => {
    if (!turmaInfo) return;
    exportToCSV(`Cursistas_Turma_${turmaInfo.turma}`, modalColumns, filteredCursistas);
  };

  const effectiveObservacoes = observacoes || observacoesFallback || [];

  const obsMap = useMemo(() => {
    const byEmail = new Map();
    const byNome = new Map();

    effectiveObservacoes.forEach(o => {
      const email = (o.email_cursista || '').trim().toLowerCase();
      if (email) {
        if (!byEmail.has(email)) byEmail.set(email, []);
        byEmail.get(email).push(o);
      }
      const nomeNorm = normalizeString(o.nome_cursista || '');
      if (nomeNorm) {
        if (!byNome.has(nomeNorm)) byNome.set(nomeNorm, []);
        byNome.get(nomeNorm).push(o);
      }
    });

    return { byEmail, byNome };
  }, [effectiveObservacoes]);

  const getObsForCursista = (cursista) => {
    if (!cursista) return null;
    const emailKey = (cursista.email || '').trim().toLowerCase();
    if (emailKey && obsMap.byEmail.has(emailKey)) {
      const list = obsMap.byEmail.get(emailKey);
      return list[list.length - 1] || null;
    }
    const nomeNorm = normalizeString(cursista.nome || '');
    if (nomeNorm && obsMap.byNome.has(nomeNorm)) {
      const list = obsMap.byNome.get(nomeNorm);
      return list[list.length - 1] || null;
    }
    return null;
  };

  const totalObservadosNaTurma = useMemo(() => {
    if (!turmaInfo || !turmaInfo.cursistas) return 0;
    return turmaInfo.cursistas.filter(c => {
      const obs = getObsForCursista(c);
      return obs && (obs.is_realizada || String(obs.observacao_realizada || '').toLowerCase().includes('sim'));
    }).length;
  }, [turmaInfo, obsMap]);

  const handleOpenObs = (cursista) => {
    setSelectedCursistaDossie(cursista);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 29, 61, 0.65)',
      backdropFilter: 'blur(5px)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
      padding: '1.5rem'
    }} onClick={onClose}>
      <div className="animate-fade-in" style={{
        background: 'white',
        borderRadius: '16px',
        width: '96%',
        maxWidth: '1280px',
        maxHeight: '92vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: 'var(--shadow-lg)',
        overflow: 'hidden'
      }} onClick={e => e.stopPropagation()}>
        
        {/* Modal Header */}
        <div style={{
          background: 'linear-gradient(135deg, var(--color-primary-dark) 0%, var(--color-primary-mid) 100%)',
          color: 'white',
          padding: '1.1rem 1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <span style={{ fontSize: '0.75rem', backgroundColor: 'var(--color-accent-green)', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '4px', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.5px' }}>
              🏫 {turmaInfo.turma}
            </span>
            <h2 style={{ fontSize: '1.2rem', marginTop: '0.35rem', fontWeight: 700, color: '#f1f5f9', margin: '0.35rem 0 0 0' }}>
              {turmaInfo.componente} • {turmaInfo.anoFormativo} {turmaInfo.turno ? `(${turmaInfo.turno})` : ''}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.15)',
              border: 'none',
              color: 'white',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              fontSize: '1rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'}
            title="Fechar modal"
          >
            ✕
          </button>
        </div>

        {/* Modal Content - Body com rolagem */}
        <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Bloco de Informações da Turma, Formador e Tutor */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            
            {/* Formador */}
            <div style={{ backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <h4 style={{ fontSize: '0.85rem', color: 'var(--color-primary-dark)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                🎓 Formador Responsável
              </h4>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-text-main)' }}>
                {turmaInfo.formador}
              </div>
              {turmaInfo.emailFormador ? (
                <div style={{ marginTop: '0.3rem', fontSize: '0.82rem' }}>
                  <a href={`mailto:${turmaInfo.emailFormador}`} style={{ color: 'var(--color-accent-blue)', textDecoration: 'none', wordBreak: 'break-all' }}>
                    ✉️ {turmaInfo.emailFormador}
                  </a>
                </div>
              ) : (
                <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>Sem e-mail cadastrado</span>
              )}
            </div>

            {/* Tutor */}
            <div style={{ backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <h4 style={{ fontSize: '0.85rem', color: 'var(--color-primary-dark)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                👤 Tutor Responsável
              </h4>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-text-main)' }}>
                {turmaInfo.tutor}
              </div>
              {turmaInfo.emailTutor ? (
                <div style={{ marginTop: '0.3rem', fontSize: '0.82rem' }}>
                  <a href={`mailto:${turmaInfo.emailTutor}`} style={{ color: 'var(--color-accent-blue)', textDecoration: 'none', wordBreak: 'break-all' }}>
                    ✉️ {turmaInfo.emailTutor}
                  </a>
                </div>
              ) : (
                <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>Sem e-mail cadastrado</span>
              )}
              {turmaInfo.nreTutor && (
                <div style={{ marginTop: '0.2rem', fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                  📍 NRE: {turmaInfo.nreTutor}
                </div>
              )}
            </div>

            {/* Dados da Turma */}
            <div style={{ backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <h4 style={{ fontSize: '0.85rem', color: 'var(--color-primary-dark)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                📅 Horário & Sala
              </h4>
              <div style={{ fontSize: '0.85rem', color: 'var(--color-text-main)' }}>
                <b>Dia:</b> {turmaInfo.diaSemana || 'Não informado'}
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--color-text-main)', marginTop: '0.2rem' }}>
                <b>Horário:</b> {turmaInfo.horarioInicial ? `${turmaInfo.horarioInicial} às ${turmaInfo.horarioFim}` : 'Não informado'}
              </div>
              {turmaInfo.linkClassroom && (
                <div style={{ marginTop: '0.5rem' }}>
                  <a
                    href={turmaInfo.linkClassroom}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-block',
                      backgroundColor: 'var(--color-accent-green)',
                      color: 'white',
                      padding: '0.3rem 0.7rem',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      textDecoration: 'none'
                    }}
                  >
                    🔗 Acessar Google Classroom
                  </a>
                </div>
              )}
            </div>

          </div>

          {/* Seção da Lista de Cursistas */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
                  👥 Cursistas da Turma ({turmaInfo.cursistas.length})
                </h3>
                <span style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: totalObservadosNaTurma > 0 ? '#166534' : '#64748b',
                  backgroundColor: totalObservadosNaTurma > 0 ? '#dcfce7' : '#f1f5f9',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '9999px',
                  border: totalObservadosNaTurma > 0 ? '1px solid #bbf7d0' : '1px solid #e2e8f0'
                }}>
                  🎯 {totalObservadosNaTurma} observados ({Math.round((totalObservadosNaTurma / (turmaInfo.cursistas.length || 1)) * 100)}%)
                </span>
              </div>
              
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Filtrar aluno por nome ou e-mail..."
                  value={cursistaSearch}
                  onChange={(e) => setCursistaSearch(e.target.value)}
                  style={{ padding: '0.45rem 0.8rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', width: '260px' }}
                />
              </div>
            </div>

            <div className="table-responsive" style={{ maxHeight: '420px', overflowY: 'auto', overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
              <table className="data-table" style={{ width: '100%', minWidth: '940px', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--color-primary-dark)', color: 'white', textAlign: 'left', position: 'sticky', top: 0, zIndex: 10 }}>
                    <th style={{ padding: '0.65rem 0.6rem', width: '35px', textAlign: 'center' }}>#</th>
                    <th style={{ padding: '0.65rem 0.8rem', minWidth: '160px' }}>Nome do Cursista</th>
                    <th style={{ padding: '0.65rem 0.8rem', minWidth: '170px' }}>E-mail</th>
                    <th style={{ padding: '0.65rem 0.6rem', width: '90px', textAlign: 'center' }}>CGM</th>
                    <th style={{ padding: '0.65rem 0.8rem', width: '110px' }}>Município</th>
                    <th style={{ padding: '0.65rem 0.6rem', minWidth: '140px', textAlign: 'center' }}>Evento Formativo (a partir de 21/09/2026)</th>
                    <th style={{ padding: '0.65rem 0.6rem', minWidth: '125px', textAlign: 'center' }}>Meets (21/09/2026)</th>
                    <th style={{ padding: '0.65rem 0.6rem', textAlign: 'center', width: '105px' }}>Status Obs.</th>
                    <th style={{ padding: '0.65rem 0.6rem', textAlign: 'center', minWidth: '220px' }}>Gravações & Links</th>
                    <th style={{ padding: '0.65rem 0.6rem', textAlign: 'center', width: '55px' }}>Ver</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCursistas.length === 0 ? (
                    <tr>
                      <td colSpan="10" style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--color-text-muted)' }}>
                        Nenhum cursista encontrado.
                      </td>
                    </tr>
                  ) : (
                    filteredCursistas.map((c, idx) => {
                      const obs = getObsForCursista(c);
                      const freq = resolverFrequenciaNaLista(freqLista, c, turmaInfo);
                      const meetColors = freq ? (
                        freq.meetCor === 'verde'
                          ? { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' }
                          : freq.meetCor === 'laranja'
                            ? { bg: '#ffedd5', color: '#c2410c', border: '#fdba74' }
                            : { bg: '#fee2e2', color: '#b91c1c', border: '#fecaca' }
                      ) : null;
                      const isRealizada = obs && (obs.is_realizada || String(obs.observacao_realizada || '').toLowerCase().includes('sim'));
                      const hasPratica = obs && obs.link_gravacao_pratica;
                      const hasFeedback = obs && obs.link_gravacao_feedback;
                      const hasPlanejamento = obs && obs.link_planejamento;

                      return (
                        <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? 'white' : '#f8fafc', borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '0.6rem 0.6rem', fontWeight: 600, color: 'var(--color-text-muted)', textAlign: 'center' }}>{idx + 1}</td>
                          <td style={{ padding: '0.6rem 0.8rem', fontWeight: 700 }}>
                            <button
                              type="button"
                              onClick={() => setSelectedCursistaDossie(c)}
                              style={{
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                margin: 0,
                                font: 'inherit',
                                fontWeight: 700,
                                color: 'var(--color-primary-dark)',
                                cursor: 'pointer',
                                textAlign: 'left',
                                textDecoration: 'underline',
                                textDecorationColor: 'transparent',
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--color-accent-blue)'; e.currentTarget.style.textDecorationColor = 'var(--color-accent-blue)'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--color-primary-dark)'; e.currentTarget.style.textDecorationColor = 'transparent'; }}
                              title={`Abrir Dossiê Pedagógico de ${c.nome}`}
                            >
                              {c.nome}
                            </button>
                          </td>
                          <td style={{ padding: '0.6rem 0.8rem' }}>
                            {c.email ? (
                              <a href={`mailto:${c.email}`} style={{ color: 'var(--color-accent-blue)', textDecoration: 'none', wordBreak: 'break-all' }}>
                                {c.email}
                              </a>
                            ) : (
                              <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>-</span>
                            )}
                          </td>
                          <td style={{ padding: '0.6rem 0.6rem', color: 'var(--color-text-muted)', textAlign: 'center', whiteSpace: 'nowrap' }}>{c.cgm || '-'}</td>
                          <td style={{ padding: '0.6rem 0.8rem', color: 'var(--color-text-muted)' }}>{c.municipios || '-'}</td>
                          <td style={{ padding: '0.6rem 0.6rem', textAlign: 'center', fontWeight: 700, color: freq ? ((freq.presencaPct ?? 0) >= 75 ? '#15803d' : '#c2410c') : '#94a3b8' }}>
                            {freq ? freq.presencaStr : '—'}
                          </td>
                          <td style={{ padding: '0.6rem 0.6rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                            {freq ? (
                              <span style={{
                                display: 'inline-block',
                                backgroundColor: meetColors.bg,
                                color: meetColors.color,
                                border: `1px solid ${meetColors.border}`,
                                padding: '0.2rem 0.55rem',
                                borderRadius: '999px',
                                fontSize: '0.72rem',
                                fontWeight: 800
                              }}>
                                {freq.meetPresente ? '✓ Presente' : '✕ Ausente'}
                              </span>
                            ) : (
                              <span style={{ color: '#94a3b8' }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: '0.6rem 0.6rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                            {isRealizada ? (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                padding: '0.2rem 0.55rem',
                                borderRadius: '9999px',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                backgroundColor: '#dcfce7',
                                color: '#15803d',
                                border: '1px solid #bbf7d0',
                                whiteSpace: 'nowrap'
                              }}>
                                ✓ Realizada
                              </span>
                            ) : (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                padding: '0.2rem 0.55rem',
                                borderRadius: '9999px',
                                fontSize: '0.72rem',
                                fontWeight: 600,
                                backgroundColor: '#f1f5f9',
                                color: '#64748b',
                                border: '1px solid #e2e8f0',
                                whiteSpace: 'nowrap'
                              }}>
                                Pendente
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '0.6rem 0.6rem', textAlign: 'center' }}>
                            <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', justifyContent: 'center', flexWrap: 'nowrap' }}>
                              {hasPratica && (
                                <a
                                  href={obs.link_gravacao_pratica}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Gravação da Prática Pedagógica"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.2rem',
                                    backgroundColor: '#eff6ff',
                                    color: '#1d4ed8',
                                    border: '1px solid #bfdbfe',
                                    padding: '0.25rem 0.45rem',
                                    borderRadius: '6px',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    textDecoration: 'none',
                                    whiteSpace: 'nowrap',
                                    transition: 'all 0.15s ease'
                                  }}
                                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#dbeafe'}
                                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#eff6ff'}
                                >
                                  🎥 Prática
                                </a>
                              )}
                              {hasFeedback && (
                                <a
                                  href={obs.link_gravacao_feedback}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Gravação do Feedback / Diálogo Formativo"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.2rem',
                                    backgroundColor: '#fdf2f8',
                                    color: '#be185d',
                                    border: '1px solid #fbcfe8',
                                    padding: '0.25rem 0.45rem',
                                    borderRadius: '6px',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    textDecoration: 'none',
                                    whiteSpace: 'nowrap',
                                    transition: 'all 0.15s ease'
                                  }}
                                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fce7f3'}
                                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#fdf2f8'}
                                >
                                  🗣️ Feedback
                                </a>
                              )}
                              {hasPlanejamento && (
                                <a
                                  href={obs.link_planejamento}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Planejamento Pedagógico (PDP)"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.2rem',
                                    backgroundColor: '#f0fdf4',
                                    color: '#15803d',
                                    border: '1px solid #bbf7d0',
                                    padding: '0.25rem 0.45rem',
                                    borderRadius: '6px',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    textDecoration: 'none',
                                    whiteSpace: 'nowrap',
                                    transition: 'all 0.15s ease'
                                  }}
                                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#dcfce7'}
                                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f0fdf4'}
                                >
                                  📄 PDP
                                </a>
                              )}
                              {!hasPratica && !hasFeedback && !hasPlanejamento && (
                                <span style={{ color: '#94a3b8', fontSize: '0.75rem', fontStyle: 'italic' }}>Sem links</span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '0.6rem 0.6rem', textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenObs(c)}
                              title={`Abrir Dossiê Pedagógico, Evolução e Observações de ${c.nome}`}
                              style={{
                                background: 'linear-gradient(135deg, #0b3c5d 0%, #0072bc 100%)',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                padding: '0.3rem 0.55rem',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                lineHeight: 1,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-1px)';
                                e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.18)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.12)';
                              }}
                            >
                              📊 Dossiê
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div style={{ padding: '1rem 1.5rem', backgroundColor: '#f1f5f9', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={handleExportCSV}
              style={{
                backgroundColor: '#0b3c5d',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.5rem 0.9rem',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <span>📊</span> Baixar CSV
            </button>

            <button
              onClick={handlePrintPDF}
              style={{
                backgroundColor: '#002d5c',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.5rem 0.9rem',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <span>📄</span> Imprimir Lista (PDF)
            </button>
          </div>

          <button
            onClick={onClose}
            className="btn-secondary"
            style={{ padding: '0.5rem 1.2rem', fontWeight: 600 }}
          >
            Fechar
          </button>
        </div>

      </div>

      {/* Modal de Dossiê Pedagógico Completo */}
      {selectedCursistaDossie && (
        <DossieCursistaModal
          cursista={selectedCursistaDossie}
          turmaInfo={turmaInfo}
          observacoes={effectiveObservacoes}
          onClose={() => setSelectedCursistaDossie(null)}
          onSaveObservacao={onSaveObservacao}
        />
      )}
    </div>
  );
}
