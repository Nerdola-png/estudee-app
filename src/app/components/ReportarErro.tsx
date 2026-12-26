'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/app/components/ui/button';
import { useReportarErro } from '@/hooks/use-reporte';
import { MOTIVOS_REPORTE, reporteSchema, type ReporteForm } from '@/schema/reporte';

export function ReportarErro({ questaoId }: { questaoId: string }) {
  const [aberto, setAberto] = useState(false);
  const reportar = useReportarErro();
  const { register, handleSubmit, formState: { errors } } = useForm<ReporteForm>({
    resolver: zodResolver(reporteSchema),
    defaultValues: { descricao: '' },
  });

  if (reportar.isSuccess) {
    return <p role="status" className="mt-4 text-sm text-muted">Obrigado. Vamos conferir esta questão.</p>;
  }

  if (!aberto) {
    return (
      <button type="button" onClick={() => setAberto(true)} className="mt-4 text-sm text-muted underline hover:text-text-base">
        Reportar erro nesta questão
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit((dados) => reportar.mutate({ questaoId, ...dados }))}
      className="mt-4 space-y-3 rounded-lg border border-border bg-bg/50 p-4"
    >
      <label className="block text-sm text-muted">
        O que está errado?
        <select {...register('motivo')} className="mt-1 block w-full rounded-lg border border-border bg-bg p-2 text-sm text-text-base">
          <option value="">Escolha…</option>
          {Object.entries(MOTIVOS_REPORTE).map(([valor, rotulo]) => (
            <option key={valor} value={valor}>{rotulo}</option>
          ))}
        </select>
      </label>
      {errors.motivo && <p role="alert" className="text-sm text-red-400">{errors.motivo.message}</p>}
      <label className="block text-sm text-muted">
        Detalhes (opcional)
        <textarea {...register('descricao')} rows={3} maxLength={1000} className="mt-1 block w-full rounded-lg border border-border bg-bg p-2 text-sm text-text-base" />
      </label>
      {reportar.error && (
        <p role="alert" className="text-sm text-red-400">
          {reportar.error.message.includes('Limite diário')
            ? 'Você atingiu o limite de reportes de hoje.'
            : 'Não foi possível enviar. Tente novamente.'}
        </p>
      )}
      <div className="flex gap-3">
        <Button type="submit" disabled={reportar.isPending} className="bg-accent text-bg hover:bg-accent2">
          {reportar.isPending ? 'Enviando…' : 'Enviar'}
        </Button>
        <Button type="button" variant="outline" onClick={() => setAberto(false)}>Cancelar</Button>
      </div>
    </form>
  );
}
