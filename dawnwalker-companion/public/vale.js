// Editorial annotations keyed by persistent step IDs, independent of the player's save.
const equipment = {
  '02-01': ['Tall Boots'],
  '02-07': ['Manual Forager'],
  '03-13': ['Manual Burning Blood'],
  '03-15': ['Ancient Hero’s Armour', 'The Hand of Fate'],
  '05-07a': ['Tíbia do santo'],
  '05-09': ['Medicus I', 'Amalgam', 'Forbidden Sigils'],
  '05-14': ['Conjunto do Árbitro aprimorado'],
  '06-05': ['Anel de Andrei'],
  '06-07': ['Aether Flow', 'Mapa Pond Islet', 'Mapa Split Rock'],
  '06-10': ['Medicus I', 'Ring of Focus'],
  '07-14': ['Anel de pedra roxa'],
  '07-14b': ['Vrakhiric Bracers'],
  '08-06d': ['Anel do astrólogo'],
  '08-07': ['Semente plantada', 'Planta colhida'],
  '08-08': ['Bracelete misterioso'],
  '09-01': ['Primeiro relicário'],
  '09-02': ['Segundo relicário'],
  '09-07': ['Unholy Fervour', 'Knightly Ring'],
  '09-13': ['Ancient Footwear'],
};
const tips = {
  '00-01':
    'Selecione Equilibrada. Na conversa com Lunka, sugiro “O que está acontecendo?” para obter contexto. Preferência de diálogo, sem efeito mecânico confirmado.',
  '00-06':
    'Quando Lunka perguntar pela mãe, sugiro “Deixe que eu dou para ela” pelo tom da conversa. Efeito mecânico desconhecido.',
  '01-08': 'Fique para ler com Anca antes de voltar para casa. Use o relógio da vila até abrir o mapa.',
  '02-02': 'Reserve um segmento para ir ao moinho. Confira a cobrança na ampulheta antes de avançar.',
  '02-03':
    'Conversar com o supervisor pode custar um segmento. Se entregar seus pertences, recupere-os na saída.',
  '02-06': 'Faça o resgate agora. A janela começa com o pedido no jogo.',
  '03-06':
    'Peça a recompensa especial. Se o relógio recuar um dia, registre a devolução abaixo uma única vez.',
  '03-15':
    'Antes de trocar de armadura, confira as penalidades. Invista em Vigor e procure os manuais Second Skin I e II para os conjuntos médio e pesado.',
  '04-01':
    'No armeiro de Maragir, confira Second Skin I. Prefira a armadura leve enquanto a penalidade estiver ativa.',
  '05-13': 'Para priorizar regeneração, beba. Confira a sala lateral antes da decisão.',
  '06-05': 'Escolha o anel e volte à anciã antes de explorar.',
  '07-14':
    'Para ampliar a investigação, guarde o anel e consulte a Matriarca. Confira a ampulheta, pois as opções custam um ou três segmentos.',
  '08-03': 'Quando Drogos pedir ajuda, vá diretamente a Marat. A janela é de 16 segmentos desde o pedido.',
  '08-04': 'Fale com Marat agora. Deixe as visitas próximas para depois.',
  '09-09a': 'Confira a relíquia antes de confirmar a entrega. Prefira a tíbia se estiver disponível.',
  '10-01':
    'Faça um save manual separado antes da negociação. Para a rota do acordo, peça sua família de volta e confirme que aceita.',
  '10-02':
    'Siga a rota escolhida. Na rota do acordo, use o sinal à noite e acompanhe o diário até os créditos.',
};
const branches = {
  '02-03': [
    ['Entreguei os pertences', 'Recupere-os na saída.'],
    ['Mantive os pertences', 'A recuperação pode ser marcada como incompatível.'],
  ],
  '05-13': [
    ['Beber', 'Confira Font of Life nas habilidades.'],
    ['Deixar Anca usar', 'Confira o diálogo de Anca.'],
    ['Destruir', 'Procure Ancient Greaves antes de sair.'],
  ],
  '07-14': [
    ['Guardar e investigar', 'Consulte a Matriarca antes de sair da região.'],
    ['Entregar a Farkas', 'Confira o encerramento no diário.'],
  ],
  '10-01': [
    ['Acordo', 'Prossiga para o sinal noturno.'],
    ['Crake', 'Com a sequência de Crake concluída, procure Rise at Dawn e fale com ele.'],
    ['Lacra', 'Conclua os pedidos de Lacra e siga o objetivo final dela.'],
    ['Solo', 'Use o save de mundo aberto e siga o objetivo de entrada no castelo.'],
  ],
};
const references = {
  '02-02': 'https://www.powerpyx.com/blood-of-dawnwalker-the-firebrand-walkthrough/',
  '03-06': 'https://www.powerpyx.com/blood-of-dawnwalker-letters-to-lunka-walkthrough/',
  '03-15': 'https://www.powerpyx.com/blood-of-dawnwalker-how-to-get-proficient-with-medium-heavy-armor/',
  '05-13': 'https://www.dawnwalker.cc/font-of-life',
  '07-14': 'https://www.powerpyx.com/blood-of-dawnwalker-the-ring-walkthrough/',
  '08-04': 'https://www.powerpyx.com/blood-of-dawnwalker-a-closer-look-walkthrough/',
  '10-01': 'https://www.powerpyx.com/the-blood-of-dawnwalker-all-endings-guide/',
};

async function note(stepId, group, index, value) {
  try {
    const data = await api('/api/state/notes', {
      method: 'POST',
      body: JSON.stringify({ stepId, group, index, value, campaign: app.campaign.id }),
    });
    applyView(data);
  } catch (error) {
    toast(error.message);
    render();
  }
}

function renderPlanner(prologue) {
  const { campaign, state, view } = app;
  const cur = view.current;
  const pack = campaign.id === 'vale-sangora-pt-br';
  const id = pack ? cur?.id.slice(5) : null;
  const panel = $('#planner');
  panel.replaceChildren();
  const alternative =
    id?.startsWith('10-') &&
    branches['10-01'].slice(1).some(([name]) => name === state.choices?.['vale-10-01/0']);
  if (tips[id] && !alternative) panel.append(el('p', { class: 'check', text: tips[id] }));
  if (references[id] && !alternative)
    panel.append(
      el('a', {
        href: references[id],
        target: '_blank',
        rel: 'noopener',
        text: 'Consultar guia externo · contém spoilers',
      }),
    );
  const choices = branches[id];
  if (choices) {
    const select = el(
      'select',
      { 'aria-label': 'Escolha no jogo' },
      el('option', { value: '', text: 'Registrar minha escolha' }),
    );
    for (const [title] of choices) select.append(el('option', { value: title, text: title }));
    select.value = state.choices?.[cur.id + '/0'] || '';
    select.onchange = () => note(cur.id, 'choices', 0, select.value);
    panel.append(select);
    const chosen = choices.find(([title]) => title === select.value);
    if (chosen) panel.append(el('p', { text: chosen[1] }));
  }
  if (alternative)
    panel.append(
      el('a', {
        target: '_blank',
        href: cur.source,
        rel: 'noopener',
        text: 'Guia da alternativa · contém spoilers',
      }),
    );
  if (id === '02-04' && state.choices?.['vale-02-03/0'] === 'Mantive os pertences')
    panel.append(
      el('button', {
        text: 'Não precisei recuperar os pertences',
        onclick: () => setStatus(cur.id, 'excluded'),
      }),
    );
  const planted = state.log.findLast((entry) => entry.type === 'complete' && entry.stepId === 'vale-08-07');
  if (pack && state.status['vale-08-07'] === 'done' && !state.items?.['vale-08-07/1']) {
    const now = 480 - view.deadline.segmentsLeft;
    const wait = Number.isFinite(planted?.atSegment) ? Math.max(0, 16 - now + planted.atSegment) : null;
    const plant = app.mapData.markers.find((m) => m.id === 'objective-dca79740492811ee4d6e8fbc0c287ef1');
    const reminder = el(
      'details',
      { class: 'card' },
      el('summary', {
        text:
          wait === null
            ? 'Confira a colheita no diário'
            : wait
              ? 'Voltar à planta em cerca de ' + wait + ' segmentos'
              : 'Confira a planta agora',
      }),
    );
    if (plant)
      reminder.append(el('button', { text: 'Mostrar o vaso', onclick: () => focusOn(plant.x, plant.y) }));
    panel.append(reminder);
  }
  if (id === '03-06')
    panel.append(
      el(
        'label',
        {},
        el('input', { id: 'refund', type: 'checkbox' }),
        ' Recebi um dia de volta (16 segmentos)',
      ),
    );
  if (cur?.missable || choices)
    panel.prepend(el('strong', { text: 'Salve em outro espaço antes desta etapa, se possível.' }));
  const forecast = view.forecast;
  const time = $('#forecast');
  time.hidden = prologue || !forecast;
  if (!time.hidden) {
    const reserve = pack && cur && !id.startsWith('10-') ? 48 : 0;
    const estimate = el('p', {});
    const slider = el('input', {
      type: 'number',
      min: 0,
      max: 480,
      value: 0,
      inputmode: 'numeric',
      'aria-label': 'Tempo extra a simular',
    });
    function calculate() {
      const margin = forecast.margin - reserve - Math.max(0, Number(slider.value) || 0);
      estimate.textContent =
        'Margem estimada de ' +
        margin +
        ' segmentos após a reserva de ' +
        reserve +
        '. Restam ' +
        forecast.unknown +
        ' custos a confirmar e ' +
        forecast.unrecorded +
        ' anteriores sem registro. Esperas podem reduzir a margem.';
      estimate.className = margin < 0 ? 'hazard' : '';
    }
    slider.oninput = calculate;
    calculate();
    $('#time-summary').textContent =
      'Planejar os 30 dias · ' + view.deadline.segmentsLeft + ' segmentos livres';
    $('#simulation').replaceChildren(
      el('p', {
        text:
          'Custos conhecidos · história e requisitos ' +
          forecast.main.known +
          ' (mais ' +
          forecast.main.unknown +
          ' incertos) · roteiro pendente ' +
          forecast.known +
          '. Um dia tem 16 segmentos.',
      }),
      el('label', {}, 'Simular espera ou desvio ', slider),
      estimate,
    );
  }
  const recovery = $('#recovery');
  recovery.replaceChildren();
  recovery.hidden = !view.recovery?.length;
  if (!recovery.hidden) {
    recovery.append(el('summary', { text: 'Revisar desvios · ' + view.recovery.length + ' fora da rota' }));
    for (const step of view.recovery)
      recovery.append(
        el('button', {
          type: 'button',
          text: 'Reabrir · ' + step.title,
          onclick: () => setStatus(step.id, 'pending'),
        }),
      );
  }
  const bag = $('#inventory');
  const rows = [];
  if (pack)
    for (const step of campaign.steps) {
      if (step.id !== cur?.id && !state.status[step.id]) continue;
      const key = step.id.slice(5);
      const items = [...(equipment[key] || [])];
      if (key === '05-13' && state.choices?.[step.id + '/0'] === 'Destruir') items.push('Ancient Greaves');
      items.forEach((name, i) => {
        const check = el('input', { type: 'checkbox' });
        check.checked = !!state.items?.[step.id + '/' + i];
        check.onchange = () => note(step.id, 'items', i, check.checked ? name : '');
        rows.push(el('label', {}, check, ' ' + name + ' · ' + key));
      });
    }
  bag.hidden = !rows.length;
  bag.replaceChildren(
    el('summary', {
      text:
        'Equipamentos e itens · ' + rows.filter((row) => row.firstChild.checked).length + '/' + rows.length,
    }),
    ...rows,
  );
}
