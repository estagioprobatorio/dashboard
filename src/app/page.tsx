import {
  Plataforma2027Shell,
  type CursistaPublico,
} from '@/components/Plataforma2027Shell';
import { getDadosGerais } from '@/services/googleSheetsApi';
import type { Turma } from '@/types/estagio';

export const revalidate = 3600;

export default async function HomePage() {
  let turmas: Turma[] = [];
  let cursistas: CursistaPublico[] = [];
  let totalFormadoresUnicos: number | undefined;
  let atualizadoEm: string | undefined;
  let loadError: string | null = null;

  try {
    const dados = await getDadosGerais();
    turmas = dados.turmas;
    // Remove dados sensíveis (CPF e RG) antes de serializar para o Client Component
    cursistas = dados.cursistas.map(({ cpf: _cpf, rg: _rg, ...rest }) => rest);
    totalFormadoresUnicos = dados.totalFormadoresUnicos;
    atualizadoEm = dados.atualizadoEm;
  } catch (error) {
    loadError =
      error instanceof Error
        ? error.message
        : 'Não foi possível carregar os dados da planilha institucional.';
  }

  return (
    <Plataforma2027Shell
      turmas={turmas}
      cursistas={cursistas}
      totalFormadoresUnicos={totalFormadoresUnicos}
      atualizadoEm={atualizadoEm}
      loadError={loadError}
    />
  );
}
