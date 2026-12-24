'use client';

import { Camera } from 'lucide-react';
import { Secao } from './Secao';
import { FOTO_MAXIMO_BYTES, FOTO_MAXIMO_MB } from '@/schema/foto';
import { useState, useRef } from 'react';
import { Field } from '@/app/components/Field';
import { Button } from '@/app/components/ui/button';
import { useRemoverAvatar, useUploadAvatar } from '@/hooks/use-perfil';

interface AvatarSectionProps {
  avatarUrlInicial: string | null;
  userId: string;
  nomeCompleto: string;
}

export function AvatarSection({
  avatarUrlInicial,
  userId,
  nomeCompleto,
}: AvatarSectionProps) {
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [arquivoSelecionado, setArquivoSelecionado] = useState<File | null>(null);
  const [confirmandoRemocao, setConfirmandoRemocao] = useState(false);
  const [aviso, setAviso] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadAvatar = useUploadAvatar(userId);
  const removerAvatar = useRemoverAvatar(userId);
  const ocupado = uploadAvatar.isPending || removerAvatar.isPending;

  // Gerar iniciais do nome para avatar padrão
  const iniciais = nomeCompleto
    .split(' ')
    .map((nome) => nome[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleSelecionarArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    setAviso('');

    // Validar tipo de arquivo (PNG, JPEG, WebP - conforme bucket do Supabase)
    const tiposPermitidos = [
      'image/png',
      'image/jpeg',
      'image/webp',
    ];
    if (!tiposPermitidos.includes(arquivo.type)) {
      setAviso('Tipo de arquivo não permitido. Use PNG, JPEG ou WebP.');
      return;
    }

    if (arquivo.size > FOTO_MAXIMO_BYTES) {
      setAviso(`Arquivo muito grande. Tamanho máximo: ${FOTO_MAXIMO_MB} MB.`);
      return;
    }

    setArquivoSelecionado(arquivo);

    // Criar preview
    const reader = new FileReader();
    reader.onload = (event) => {
      setAvatarPreview(event.target?.result as string);
    };
    reader.readAsDataURL(arquivo);
  };

  const handleUpload = async () => {
    if (!arquivoSelecionado) return;

    try {
      await uploadAvatar.mutateAsync(arquivoSelecionado);
      setArquivoSelecionado(null);
    } catch (error) {
      // Erro tratado pelo hook
    }
  };

  const handleCancelarUpload = () => {
    setArquivoSelecionado(null);
    setAvatarPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoverAvatar = () => {
    setConfirmandoRemocao(false);
    uploadAvatar.reset();
    removerAvatar.mutate(undefined, {
      onSettled: () => {
        setAvatarPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      },
    });
  };

  return (
    <Secao Icone={Camera} titulo="Foto de perfil" descricao="É a foto que aparece na barra lateral.">

      <div className="flex items-center gap-4 [@media(min-height:860px)]:flex-col [@media(min-height:860px)]:text-center">
        {/* Avatar atual/preview */}
        <div className="relative shrink-0">
          {avatarPreview ? (
            <img
              src={avatarPreview}
              alt="Preview do avatar"
              className="h-20 w-20 [@media(min-height:860px)]:h-28 [@media(min-height:860px)]:w-28 rounded-full object-cover ring-2 ring-border"
            />
          ) : avatarUrlInicial ? (
            <img
              src={avatarUrlInicial}
              alt="Avatar atual"
              className="h-20 w-20 [@media(min-height:860px)]:h-28 [@media(min-height:860px)]:w-28 rounded-full object-cover ring-2 ring-border"
            />
          ) : (
            <div className="flex h-20 w-20 [@media(min-height:860px)]:h-28 [@media(min-height:860px)]:w-28 items-center justify-center rounded-full bg-accent text-xl font-bold text-bg ring-2 ring-border">
              {iniciais}
            </div>
          )}

          {/* Loading overlay */}
          {ocupado && (
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-bg/60">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            </div>
          )}
        </div>

        {/* Botões de ação */}
        <div className="min-w-0 space-y-2 [@media(min-height:860px)]:flex [@media(min-height:860px)]:flex-col [@media(min-height:860px)]:items-center">
          {!arquivoSelecionado ? (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleSelecionarArquivo}
                className="hidden"
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-accent text-bg hover:bg-accent2"
                >
                  Trocar foto
                </Button>
                {avatarUrlInicial && !confirmandoRemocao && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmandoRemocao(true)}
                    disabled={ocupado}
                  >
                    {removerAvatar.isPending ? 'Removendo…' : 'Remover'}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-muted">{arquivoSelecionado.name}</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={handleUpload}
                  disabled={uploadAvatar.isPending}
                  className="bg-accent text-bg hover:bg-accent2"
                >
                  {uploadAvatar.isPending ? 'Enviando...' : 'Salvar foto'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancelarUpload}
                  disabled={uploadAvatar.isPending}
                >
                  Cancelar
                </Button>
              </div>
            </>
          )}

          {confirmandoRemocao && (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-text-base">Remover sua foto?</p>
              <Button type="button" onClick={handleRemoverAvatar} className="bg-red-600 text-white hover:bg-red-500">
                Sim, remover
              </Button>
              <Button type="button" variant="outline" onClick={() => setConfirmandoRemocao(false)}>
                Cancelar
              </Button>
            </div>
          )}

          {aviso && <p role="alert" className="text-sm text-red-500">{aviso}</p>}

          {removerAvatar.isError && (
            <p role="alert" className="text-sm text-red-500">{removerAvatar.error.message}</p>
          )}

          {uploadAvatar.isError && (
            <p className="text-sm text-red-500">
              {uploadAvatar.error?.message ||
                'Falha ao fazer upload. Tente novamente.'}
            </p>
          )}

          <p className="text-xs text-muted">
            Formatos permitidos: PNG, JPEG, WebP. Tamanho máximo: {FOTO_MAXIMO_MB} MB.
          </p>
        </div>
      </div>
    </Secao>
  );
}