'use server';

import { revalidateTag } from 'next/cache';
import { DADOS_EP_CACHE_TAG, reservarVaga } from '@/services/googleSheetsApi';
import type { ReservaVagaRequest, ReservaVagaResponse } from '@/types/estagio';

export async function reservarVagaAction(
  payload: ReservaVagaRequest
): Promise<ReservaVagaResponse> {
  const cpfDigits = payload.cpf.replace(/\D/g, '');
  const cgm = payload.cgm.trim();
  const nome = payload.nome.trim();
  const idTurma = payload.idTurma.trim();

  if (cpfDigits.length !== 11 || !cgm || !nome || !idTurma) {
    return {
      status: 'ERRO',
      message: 'Preencha CPF válido (11 dígitos), CGM, nome completo e turma.',
    };
  }

  try {
    const result = await reservarVaga({
      cpf: cpfDigits,
      cgm,
      nome,
      idTurma,
    });

    if (result.status === 'SUCESSO') {
      revalidateTag(DADOS_EP_CACHE_TAG);
    }

    return result;
  } catch (error) {
    return {
      status: 'ERRO',
      message:
        error instanceof Error
          ? error.message
          : 'Erro inesperado ao registrar intenção de vaga.',
    };
  }
}
