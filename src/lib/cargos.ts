type Corporacao = { corporacao: string; estado: string };

// Opções do filtro "Cargo": a corporação inteira e, abaixo, cada estado com questões.
// O id segue o formato que iniciar_sessao espera: "Corporação" ou "Corporação|UF".
export function opcoesDeCargo(linhas: Corporacao[]) {
  const estados = new Map<string, string[]>();
  for (const { corporacao, estado } of linhas) {
    const lista = estados.get(corporacao) ?? [];
    if (estado && estado !== 'Nacional') lista.push(estado);
    estados.set(corporacao, lista);
  }

  return [...estados.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
    .flatMap(([corporacao, ufs]) => [
      { id: corporacao, nome: ufs.length > 0 ? `${corporacao} (todas)` : corporacao },
      ...[...ufs].sort().map((uf) => ({ id: `${corporacao}|${uf}`, nome: `${corporacao} – ${uf}` })),
    ]);
}
