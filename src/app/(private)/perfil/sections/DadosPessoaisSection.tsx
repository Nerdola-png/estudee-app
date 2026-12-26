'use client';

import { UserRound } from 'lucide-react';
import { Secao } from './Secao';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { Field } from '@/app/components/Field';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import {
  useEnviarCodigoSMS,
  useVerificarCodigoSMS,
} from '@/hooks/use-perfil';
import { perfilSchema, type PerfilData } from '@/schema/perfil';

// Lista fixa: as opções precisam existir já na primeira renderização, senão o select
// não consegue mostrar o valor salvo.
const CONCURSOS = [
  { id: 'federal', nome: 'Concursos Federais' },
  { id: 'estadual', nome: 'Concursos Estaduais' },
  { id: 'municipal', nome: 'Concursos Municipais' },
  { id: 'vestibular', nome: 'Vestibulares' },
  { id: 'oab', nome: 'OAB' },
  { id: 'enem', nome: 'Enem' },
  { id: 'fuvest', nome: 'Fuvest' },
  { id: 'unicamp', nome: 'Unicamp' },
  { id: 'ita', nome: 'ITA' },
  { id: 'ime', nome: 'IME' },
  { id: 'bb', nome: 'Banco do Brasil' },
  { id: 'caixa', nome: 'Caixa Econômica' },
  { id: 'bndes', nome: 'BNDES' },
  { id: 'ibama', nome: 'IBAMA' },
  { id: 'icmbio', nome: 'ICMBio' },
  { id: 'pf', nome: 'Polícia Federal' },
  { id: 'prf', nome: 'Polícia Rodoviária Federal' },
  { id: 'receita', nome: 'Receita Federal' },
  { id: 'fiscal', nome: 'Fiscal Tributário' },
  { id: 'magisterio', nome: 'Magistério' },
  { id: 'saude', nome: 'Área da Saúde' },
  { id: 'ti', nome: 'Tecnologia da Informação' },
  { id: 'outro', nome: 'Outro' },
];

interface DadosPessoaisSectionProps {
  telefoneInicial: string;
  concursoAlvoInicial: string;
}

export function DadosPessoaisSection({
  telefoneInicial,
  concursoAlvoInicial,
}: DadosPessoaisSectionProps) {
  const {
    register,
    setValue,
    formState: { errors },
  } = useFormContext<PerfilData>();

  const [telefone, setTelefone] = useState(telefoneInicial);
  const [telefoneEditavel, setTelefoneEditavel] = useState(telefoneInicial);
  const [mostrarInputTelefone, setMostrarInputTelefone] = useState(false);
  const [mostrarInputCodigo, setMostrarInputCodigo] = useState(false);
  const [codigoSms, setCodigoSms] = useState('');

  const enviarCodigoSMS = useEnviarCodigoSMS();
  const verificarCodigoSMS = useVerificarCodigoSMS();

  const handleEditarTelefone = () => {
    setMostrarInputTelefone(true);
    setMostrarInputCodigo(false);
    setCodigoSms('');
  };

  const handleEnviarCodigo = async () => {
    if (!telefoneEditavel) return;

    try {
      await enviarCodigoSMS.mutateAsync(telefoneEditavel);
      setMostrarInputCodigo(true);
      setMostrarInputTelefone(false);
    } catch (error) {
      // Erro tratado pelo hook
    }
  };

  const handleVerificarCodigo = async () => {
    if (!codigoSms || codigoSms.length !== 6) return;

    try {
      await verificarCodigoSMS.mutateAsync({
        telefone: telefoneEditavel,
        codigo: codigoSms,
      });
      // Código verificado com sucesso, salvar telefone no perfil
      setValue('telefone', telefoneEditavel);
      setTelefone(telefoneEditavel);
      setMostrarInputTelefone(false);
      setMostrarInputCodigo(false);
    } catch (error) {
      // Erro tratado pelo hook
    }
  };

  const handleCancelarEdicaoTelefone = () => {
    setTelefoneEditavel(telefone);
    setMostrarInputTelefone(false);
    setMostrarInputCodigo(false);
    setCodigoSms('');
  };

  return (
    <Secao Icone={UserRound} titulo="Dados pessoais" descricao="Telefone e a prova que você quer fazer.">

      <div className="space-y-5">
        {/* Telefone */}
        <div>
          <Field label="Telefone" error={errors.telefone?.message}>
            {!mostrarInputTelefone && !mostrarInputCodigo ? (
              <div className="flex items-center gap-2">
                <Input
                  value={telefone || 'Não informado'}
                  readOnly
                  className="h-11 bg-bg/40"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleEditarTelefone}
                  className="shrink-0"
                >
                  {telefone ? 'Alterar' : 'Adicionar'}
                </Button>
              </div>
            ) : mostrarInputTelefone ? (
              <div className="space-y-3">
                <Input
                  value={telefoneEditavel}
                  onChange={(e) => setTelefoneEditavel(e.target.value)}
                  placeholder="Ex.: 11999999999"
                  maxLength={11}
                  className="h-11"
                />
                <p className="text-xs text-muted">
                  Digite apenas números com DDD (10 ou 11 dígitos).
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={handleEnviarCodigo}
                    disabled={
                      telefoneEditavel.length < 10 ||
                      enviarCodigoSMS.isPending
                    }
                    className="bg-accent text-bg hover:bg-accent2"
                  >
                    {enviarCodigoSMS.isPending ? 'Enviando...' : 'Enviar código'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancelarEdicaoTelefone}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted">
                  Enviamos um código SMS para {telefoneEditavel}.
                </p>
                <Input
                  value={codigoSms}
                  onChange={(e) => setCodigoSms(e.target.value)}
                  placeholder="Código de 6 dígitos"
                  maxLength={6}
                  className="h-11 text-center tracking-widest"
                />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={handleVerificarCodigo}
                    disabled={codigoSms.length !== 6 || verificarCodigoSMS.isPending}
                    className="bg-accent text-bg hover:bg-accent2"
                  >
                    {verificarCodigoSMS.isPending ? 'Verificando...' : 'Verificar código'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setMostrarInputCodigo(false);
                      setMostrarInputTelefone(true);
                    }}
                  >
                    Voltar
                  </Button>
                </div>
                {(verificarCodigoSMS.isError) && (
                  <p className="text-xs text-red-500">
                    {verificarCodigoSMS.error?.message ||
                      'Código inválido. Tente novamente.'}
                  </p>
                )}
              </div>
            )}
          </Field>
        </div>

        {/* Concurso Alvo */}
        <Field label="Concurso/Prova alvo" error={errors.concurso_alvo?.message}>
          <select
            {...register('concurso_alvo')}
            className="h-11 w-full rounded-xl border border-border bg-bg/60 px-3 text-sm text-text-base outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <option value="">Selecione o concurso alvo</option>
            {CONCURSOS.map((concurso) => (
              <option key={concurso.id} value={concurso.id}>
                {concurso.nome}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </Secao>
  );
}