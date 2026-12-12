// Keep the same save IDs for all final paths. Only switch while choosing a route.
const endings = {
  Crake: {
    quest: 'Rise at Dawn',
    prerequisite: 'vale-08-05',
    phase: 'both',
    segments: 3,
    marker: '5bdc8c8a491bb4ff2462e8ad8fd0a09e',
    target: 'objective-20f4d20043dcb3b978100480b688cd4d',
    first:
      'Volte ao esconderijo Manumit pelo menos dois dias após Who Pulls the Strings. Fale com Marat quando estiver pronto.',
    last: 'Acompanhe Marat, prenda a corda, passe pelo segundo portão e abra o portão externo. Procure o intendente antes de continuar pelo diário.',
    slug: 'rise-at-dawn',
  },
  Lacra: {
    quest: 'Midnight Reckoning',
    prerequisite: 'vale-06-13',
    phase: 'night',
    segments: 0,
    marker: 'objective-c92e9a254be16a5d247315b833abf704',
    target: 'objective-8f188fc64e81312385c85dbc1254c773',
    first:
      'Volte à torre de Westridge à noite, pelo menos um dia após Our Rotten Roots. Fale com Lacra quando estiver pronto.',
    last: 'Procure a entrada das ruínas. Atravesse o templo e a masmorra, use a habilidade indicada na entrada do castelo e siga o diário.',
    slug: 'midnight-reckoning',
  },
  Solo: {
    quest: 'A Lone Wolf’s Hunt',
    phase: 'both',
    segments: 0,
    marker: 'objective-eb9b8f744a865e1a837af590fc4e17ad',
    target: 'objective-3a6ee3e244e6769b5f3389bb24d7408e',
    first:
      'Procure a entrada lateral de Greifberg. Confira o equipamento e entre sozinho quando estiver pronto.',
    last: 'Siga até a fortaleza interna. Use o Foco nas passagens e acompanhe o objetivo ativo até o final.',
    slug: 'a-lone-wolfs-hunt',
  },
};
export function branchCampaign(campaign, state, atlas) {
  const name = state.choices?.['vale-10-01/0'];
  if (campaign.id !== 'vale-sangora-pt-br' || !Object.hasOwn(endings, name)) return campaign;
  const ending = endings[name];
  return {
    ...campaign,
    steps: campaign.steps.map((step) => {
      if (!['vale-10-01', 'vale-10-02'].includes(step.id)) return step;
      const first = step.id === 'vale-10-01';
      const id = first ? ending.marker : ending.target;
      const point = atlas().find((p) => p.id === id);
      if (!point) throw Error('Falta a referência do caminho final.');
      const requires = [...step.requires];
      if (first && ending.prerequisite) requires.push(ending.prerequisite);
      return {
        ...step,
        requires,
        x: point.x,
        y: point.y,
        phase: first ? ending.phase : point.phase,
        segments: first ? ending.segments : 0,
        quest: ending.quest,
        title: first ? 'Preparar a partida · ' + name : 'Concluir a rota · ' + name,
        source: 'https://www.powerpyx.com/blood-of-dawnwalker-' + ending.slug + '-walkthrough/',
        instruction: first ? ending.first : ending.last,
        requirements: first ? ['Faça um save separado e confira o prazo antes de partir.'] : [],
        missable: first
          ? {
              title: 'Última revisão',
              detail: 'Confira os pedidos e as recompensas pendentes antes de confirmar.',
            }
          : null,
        check: first ? 'O diário passou à etapa final da rota escolhida.' : 'Você chegou aos créditos.',
      };
    }),
  };
}
