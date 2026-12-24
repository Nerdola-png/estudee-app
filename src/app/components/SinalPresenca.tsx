'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';

// Avisa o banco, a cada minuto, que o usuário logado está com o site aberto
// (é o que alimenta o "online agora" do painel de criadores).
export function SinalPresenca() {
  useEffect(() => {
    const supabase = createClient();
    const avisar = () => {
      if (document.visibilityState !== 'visible') return;
      // Falha de rede não interrompe o uso: o próximo sinal corrige.
      void supabase.rpc('registrar_presenca').then(() => undefined);
    };

    avisar();
    const intervalo = window.setInterval(avisar, 60_000);
    document.addEventListener('visibilitychange', avisar);

    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener('visibilitychange', avisar);
    };
  }, []);

  return null;
}
