// Editorial routes. Each pin references an existing atlas record, never a guessed coordinate.
// The chapter is the earliest recommended review, not a deadline.
const mysteryRoutes = [
  {
    id: "signal",
    title: "O sinal da torre",
    chapter: 1,
    source:
      "https://www.guiasgta6.com/en/easter-eggs/gta-6-vice-city-portal-tommy-vercetti/",
    note: "Rota longa · reserve um save antes de começar. Use Jason. Evite viagem rápida, troca de personagem, prisão ou morte durante a sequência. Se perder o progresso no jogo, reinicie a lista. O capítulo é uma sugestão, sem desbloqueio confirmado.",
    steps: [
      [
        "Key Lento · torre Badger R&D",
        "Suba até a sala dos cartazes LPL e JoySystem. Ligue a caixa atrás da porta e aperte o botão junto à televisão. Só saia quando a TV mostrar o letreiro Malibu.",
      ],
      ...[
        ["L", "Centro de Vice City, embaixo do entroncamento elevado", "D"],
        ["iF", "Balsero, junto ao posto Ron na divisa de South Kelly", "D"],
        [
          "Ei",
          "Key Lento, ao norte da loja de mergulho. Entre no prédio. Pode disparar um alarme",
          "•",
        ],
        ["S", "Penmarch Isle, prédio pequeno no lado norte", "A"],
        [
          "P",
          "Crosstown, a nordeste de Tyrone. Use a parede externa, não o painel de dentro",
          "•",
        ],
        [
          "A",
          "Port Gellhorn, dois quarteirões ao norte da oficina de Moses. Use a alavanca externa",
          "A",
        ],
        [
          "Ss",
          "Leste de Hamlet, atrás da Big Shots. Entre na pequena construção a leste da subestação",
          "A",
        ],
        [
          "iN",
          "Estação de tratamento de Gloriana Key, prédio elétrico a sudeste",
          "A",
        ],
        [
          "G",
          "Oeste de Hamlet, ao norte de Boone Speedway. Procure nos fundos",
          "•",
        ],
        [
          "Me",
          "Arredores de Gellhorn Raceway, a noroeste de Whisler Motorsport",
          "W",
        ],
        [
          "B",
          "Sul de Hamlet, a oeste do brechó e da loja de penhores. Painel externo",
          "D",
        ],
        ["Y", "Norte de Mariana County, ao sul de Breakwater Quarry", "W"],
      ].map(([letters, place, button], i) => [
        "LPL " + (i + 1) + "/12 · " + letters,
        place +
          ". Confira a inscrição azul “" +
          letters +
          "”. Acione apenas " +
          (button === "•" ? "o comando com um ponto" : "o comando " + button) +
          ", uma única vez." +
          (i === 11
            ? " Aguarde a mensagem U-235. Se ela não chegar, revise a sequência antes de continuar."
            : ""),
      ]),
      [
        "Hamlet · Reator 2",
        "Depois da mensagem, vá à usina a leste de Hamlet entre 19h e 6h. Localize as faíscas e puxe a alavanca à esquerda do portão do Reator 2. Confira a passagem antes de sair.",
      ],
    ].map(([place, action], i) => [
      "vice-city-portal-" + String(i + 1).padStart(3, "0"),
      place,
      action,
    ]),
  },
  {
    id: "lights",
    chapter: 2,
    title: "Luzes na estrada",
    side: "side-ufo-abduction",
    source: "https://gtavicecityhub.com/missions/ufo-abduction",
    note: "Capítulo 2 em diante · depois das 22h. Procure de carro em Kelly County. Se não ativar, tente a outra referência em uma noite diferente.",
    steps: [
      [
        "random-event-815",
        "Arredores de Port Gellhorn",
        "Procure um carro ligado, com portas abertas e faróis piscando. Desça quando ouvir o ruído. Use a lanterna e o foco para seguir as roupas pelo chão.",
        "random-event-819",
      ],
      [
        null,
        "Fim da trilha",
        "Ajude a pessoa quando puder interagir. Tente entrar novamente no carro. Guarde o nome do personagem que iniciou o encontro.",
      ],
      [
        null,
        "Próximo descanso",
        "Durma com o mesmo personagem. Quando o cenário mudar, atravesse a sala agachado, sem correr. Leia o globo para abrir a porta e resolva o painel de luzes. Marque ao voltar ao jogo livre.",
      ],
    ],
  },
  {
    id: "beacon",
    chapter: 2,
    title: "O diário do farol",
    source:
      "https://www.videogameschronicle.com/guide/gta-6-cursed-knife-ghost-ship-easter-egg-walkthrough/",
    note: "Sugestão de visita · tenha barco com equipamento de mergulho e binóculos. Tente sozinho. Salve antes da última observação, que pode ser única.",
    steps: [
      [
        "easter-egg-073",
        "Little Hardin Island · nordeste de Leonard County",
        "Depois das 22h, aproxime-se do farol. Ao ouvir vozes, olhe para o alto e acompanhe a cena até terminar.",
      ],
      [
        "easter-egg-074",
        "Ilhota a noroeste do farol",
        "Vá até a casa em ruínas, de preferência entre 22h e 4h. Procure o diário perto da lareira antiga e leia até o fim.",
      ],
      [
        "easter-egg-075",
        "Mar aberto · a leste do farol",
        "Siga de barco para leste. Quando a neblina chegar e o motor parar, mergulhe. Procure o objeto no pequeno naufrágio do fundo. O detector ajuda no escuro.",
      ],
      [
        "easter-egg-073",
        "Volta ao farol",
        "Salve antes de subir. Depois da 1h, observe o mar a nordeste com os binóculos. Marque só depois de presenciar o evento.",
      ],
    ],
  },
  {
    id: "estate",
    chapter: 3,
    title: "Quatro bilhetes",
    source: "https://gtadojo.com/guides/how-to-find-killer-karen",
    note: "Lake Bonner, perto de Waning Sands · após meia-noite. Leve a ferramenta de corte (Cut-Off Tool) do capítulo 3. Em cada ponto examine a cena e leia o bilhete. Se amanhecer, volte na noite seguinte.",
    steps: [
      [
        "easter-egg-123",
        "Extremo sul do condomínio",
        "Procure a pista sobre a cor das paredes. Examine o bilhete antes de sair.",
      ],
      [
        "easter-egg-124",
        "Garagem ao norte",
        "Siga as marcas até o interior da garagem e leia a anotação sobre o jardim.",
      ],
      [
        "easter-egg-125",
        "Piscina a sudoeste",
        "Contorne a casa pelos fundos. Examine o bilhete junto à piscina para liberar a pista seguinte.",
      ],
      [
        "easter-egg-126",
        "Canteiro de obras",
        "Ache o contêiner amarelo junto às máquinas. Use a ferramenta de corte no cadeado e leia a quarta anotação.",
      ],
      [
        "easter-egg-127",
        "Casa a noroeste",
        "Salve em outro espaço. Entre pela porta lateral da garagem e examine o caderno na bancada. Se estiver fechada, confira os quatro bilhetes. Conclua o encontro antes de marcar.",
      ],
    ],
  },
  {
    id: "memorial",
    chapter: 3,
    title: "As pistas de Jose",
    side: "side-president-russos-bunkers",
    source:
      "https://www.windowscentral.com/gaming/how-to-start-and-complete-the-gta-6-presidential-bunker-and-brainwashing-secret-mission-to-get-a-permanent-max-focus-boost",
    note: "Capítulo 3 · leve uma lanterna. O último pino é uma referência do complexo, não a entrada exata.",
    steps: [
      [
        "strangers-012",
        "Downtown · Friends of Freedom",
        "Procure Jose Bermudez sentado diante do memorial. Ouça a conversa toda até receber um endereço em Little Cuba.",
      ],
      [
        "easter-egg-149",
        "Little Cuba · apartamento com bandeira cubana",
        "Suba pela escada à direita. Confira o rádio, o quadro acima dele, a planta projetada, as duas fotos e o telefone da cozinha. Ouça a gravação e identifique a ilha na foto.",
      ],
      [
        "easter-egg-151",
        "Sharktooth Island · encosta norte",
        "Passe a elevação e procure a entrada a norte. Ligue a energia à direita. Examine a gaveta da mesa, atenda o telefone e siga o som até o rádio. Ouça as gravações, consulte o protocolo 2 e vire a foto do cofre.",
        null,
        "Entrada 010317 · cofre 2975.",
      ],
      [
        "hidden-package-112",
        "Big Pine · referência do complexo",
        "Procure uma escotilha entre as árvores à direita da entrada principal. Use o teclado na árvore. Desça, ligue a energia no extremo esquerdo e siga os bipes até as gravações. Volte, siga reto, vire à direita e passe agachado para a sala de controle. Aperte o primeiro botão e confira a sala aberta.",
        null,
        "Teclado da árvore · 085355.",
      ],
    ],
  },
  {
    id: "rumba",
    chapter: 3,
    title: "Project Rumba",
    side: "side-project-rumba",
    requires: "side-president-russos-bunkers",
    source: "https://www.gtafinder.com/gta-6/guides/presidential-bunker",
    note: "Depois de As pistas de Jose · escolha antes o personagem que deve receber o bônus de foco. Salve antes de sentar. As etapas internas não têm pinos separados.",
    steps: [
      [
        "hidden-package-112",
        "Big Pine · sala de controle",
        "Volte ao painel dentro do complexo. Aperte o segundo botão iluminado e siga pela esquerda até a sala com TV. Sente-se para começar.",
      ],
      [
        null,
        "Primeiro circuito",
        "Siga as placas de saída até retornar ao início. Atenda o telefone vermelho, passe por cima do balcão e interaja com o relógio. Siga até o escritório, entre pela janela, atenda e volte ao relógio.",
      ],
      [
        null,
        "Recepção · porta à direita",
        "Abra a porta com teclado e escolha Find the Source no computador. Siga para o laboratório, atenda o telefone e retorne ao relógio.",
        null,
        "Porta 090607 · senha do jogo President Russo 0612.",
      ],
      [
        null,
        "Último circuito",
        "No laboratório, amplie a foto até a tela mudar de cor e recolha o item. Use o relógio mais uma vez. No computador, escolha Break the Cycle. Passe pelas portas vermelhas e complete o objetivo até o fim do corredor.",
      ],
    ],
  },
];
const eggHints = {
  44: "Procure um bloco suspenso. Quebre-o e confira o que apareceu no guarda-roupa.",
  65: "Entre na garagem da casa, sente-se ao piano e toque até ouvir a segunda melodia.",
  72: "Nade para oeste do pino. Pare e aguarde. Ao ouvir um latido, ative a concentração.",
  87: "Observe a decoração de Halloween e confira o carro junto à casa.",
  91: "Olhe para o ar-condicionado na cobertura. Use os binóculos para observar a estampa do gnomo.",
  92: "Procure uma passagem baixa sob as pedras e entre agachado.",
  101: "Caminhe ao lado da igreja e aguarde a aproximação de um gato.",
  135: "Procure um gato preto no meio da rua. Acompanhe-o correndo até passar a oficina de motos.",
  138: "Use a opção de demonstração do piano e ouça o tema.",
};

const hiddenGuide = (() => {
  const eggs = mapPoints.filter((p) => p[1] === "easteregg");
  const landmarks = mapPoints.filter((p) =>
    ["shop", "transport", "food", "bank", "civic"].includes(p[1]),
  );
  const pins = L.layerGroup().addTo(map);
  const root = byId("secrets");
  let selected = "",
    all = false,
    lastCursor = -1;
  const node = (tag, text) => {
    const n = document.createElement(tag);
    n.textContent = text;
    return n;
  };
  function button(text, fn) {
    const b = node("button", text);
    b.onclick = fn;
    return b;
  }
  function locate(id, caption) {
    const p = points.get(id);
    pins.clearLayers();
    const xy = [p[4], p[3]];
    map.setView(xy, 6, { animate: false });
    const icon = L.divIcon({
      className: "mystery-pin",
      html: "?",
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });
    L.marker(xy, { icon, title: caption, zIndexOffset: 2200 })
      .bindPopup(node("span", caption))
      .addTo(pins)
      .openPopup();
    byId("map").scrollIntoView({ block: "center" });
  }
  const key = (r, i) =>
    i === r.steps.length - 1 && r.side
      ? "cutoff/" + r.side
      : "mystery/" + r.id + "/" + i;
  const done = (r) => checked.has(key(r, r.steps.length - 1));
  function change(r, i, flag) {
    const final = i === r.steps.length - 1;
    if (final && r.side) {
      if (
        !flag &&
        mysteryRoutes.some((q) => q.requires === r.side && done(q))
      ) {
        byId("mystery-body").append(
          node("p", "Reabra primeiro a sequência que depende desta missão."),
        );
        return;
      }
      for (const prefix of ["unavailable/", "later/", "passed/"])
        checked.delete(prefix + r.side);
    }
    pins.clearLayers();
    record(key(r, i), flag);
  }
  function draw() {
    if (lastCursor !== state.cursor) {
      pins.clearLayers();
      byId("egg-select").replaceChildren();
      lastCursor = state.cursor;
      selected = "";
      all = false;
      byId("egg-reveal").checked = false;
      byId("egg-search").value = "";
    }
    const chapter = missions[state.cursor]?.chapter || 5;
    const routes = mysteryRoutes.filter((r) => all || r.chapter <= chapter);
    const list = byId("mystery-select"),
      body = byId("mystery-body");
    byId("mystery-title").textContent =
      "Missões secretas e easter eggs · " +
      routes.filter((r) => !done(r)).length +
      " em aberto";
    byId("mystery-all").textContent = all
      ? "Ocultar capítulos futuros"
      : "Mostrar também os capítulos futuros";
    list.replaceChildren();
    for (const r of routes)
      list.add(
        new Option(
          (done(r) ? "✓ " : "") + "Cap. " + r.chapter + " · " + r.title,
          r.id,
        ),
      );
    const r =
      routes.find((q) => q.id === selected) ||
      routes.find(
        (q) => !done(q) && (!q.requires || checked.has("cutoff/" + q.requires)),
      ) ||
      routes[0];
    selected = list.value = r.id;
    body.replaceChildren();
    const i = done(r)
      ? r.steps.length
      : r.steps.findIndex((_, j) => !checked.has(key(r, j)));
    const locked = r.requires && !checked.has("cutoff/" + r.requires);
    drawEggs();
    if (locked && !done(r)) {
      body.append(
        node("p", "Conclua As pistas de Jose antes de iniciar esta sequência."),
      );
      return;
    }
    body.append(node("p", r.note));
    if (i < r.steps.length) {
      const [id, place, text, alternate, solution] = r.steps[i];
      body.append(
        node("b", i + 1 + "/" + r.steps.length + " · " + place),
        node("p", text),
      );
      if (solution) {
        const d = node("details", "");
        d.append(node("summary", "Revelar solução"), node("p", solution));
        body.append(d);
      }
      if (id) body.append(button("Ver no mapa", () => locate(id, place)));
      if (alternate)
        body.append(
          button("Outro ponto possível", () =>
            locate(alternate, "Outra referência do atlas"),
          ),
        );
      body.append(
        button(
          i === r.steps.length - 1 && r.side
            ? "Concluir também na lista de secundárias"
            : "Marcar etapa",
          () => change(r, i, true),
        ),
      );
    } else body.append(node("p", "Roteiro concluído."));
    if (i > 0)
      body.append(button("Desfazer etapa", () => change(r, i - 1, false)));
    if (r.id === "signal" && i > 0)
      body.append(
        button("Reiniciar sequência", () => {
          if (!confirm("Zerar somente as etapas da torre neste guia?")) return;
          r.steps.forEach((_, j) => checked.delete(key(r, j)));
          pins.clearLayers();
          save();
          render(false);
        }),
      );
    const source = node("a", "Guia externo · contém spoilers");
    source.href = r.source;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    body.append(source);
  }
  function drawEggs() {
    const show = byId("egg-reveal").checked;
    const field = byId("egg-search");
    field.hidden = !show;
    const query = show ? field.value.trim().toLowerCase() : "";
    const origin = missions[state.cursor]?.location;
    const dist = (p) =>
      origin ? Math.hypot(origin[1] - p[3], origin[2] - p[4]) : 0;
    const pending = byId("egg-pending").checked;
    const visible = eggs
      .filter(
        ([id, , name]) =>
          (!pending || !checked.has(id)) &&
          (!query ||
            [name, ...eggIndex[id]].join(" ").toLowerCase().includes(query)),
      )
      .sort((a, b) => dist(a) - dist(b));
    byId("egg-total").textContent =
      eggs.filter((p) => checked.has(p[0])).length +
      " de " +
      eggs.length +
      " pontos vistos · " +
      visible.length +
      " na seleção";
    const list = byId("egg-select"),
      box = byId("egg-body"),
      previous = list.value;
    list.replaceChildren();
    box.replaceChildren();
    for (const p of visible) {
      const id = p[0],
        area = eggIndex[id][0];
      list.add(
        new Option(
          (checked.has(id) ? "✓ " : "") +
            (show ? p[2] : area + " · #" + (eggs.indexOf(p) + 1)),
          id,
        ),
      );
    }
    if (!visible.length) {
      box.append(node("p", "Nenhum ponto encontrado."));
      return;
    }
    list.value = visible.some((p) => p[0] === previous)
      ? previous
      : visible[0][0];
    const id = list.value || visible[0][0],
      [area, raw] = eggIndex[id],
      p = points.get(id);
    const hint =
      id.startsWith("easter-egg-") && eggHints[Number(id.split("-").pop())];
    box.append(
      node("b", area),
      button("Localizar pista", () =>
        locate(id, show ? p[2] : "Pista · " + area),
      ),
    );
    const nearest = Companion.nearby(
      { x: p[3], y: p[4] },
      landmarks.map((v) => ({ x: v[3], y: v[4], name: v[2] })),
      500,
      1,
    )[0];
    if (nearest)
      box.append(
        node("p", "Referência próxima em linha reta · " + nearest.name),
      );
    const d = node("details", "");
    d.append(
      node("summary", "Revelar pista e nome original"),
      node("p", p[2]),
      node("p", hint || raw || "O atlas só informa a posição."),
    );
    box.append(d);
    box.append(
      button(checked.has(id) ? "Desmarcar visita" : "Marcar como visto", () => {
        pins.clearLayers();
        record(id, !checked.has(id));
      }),
    );
  }
  byId("mystery-all").onclick = () => {
    pins.clearLayers();
    all = !all;
    selected = "";
    draw();
  };
  byId("mystery-select").onchange = (e) => {
    pins.clearLayers();
    selected = e.target.value;
    draw();
  };
  byId("egg-search").oninput = () => {
    pins.clearLayers();
    drawEggs();
  };
  for (const id of ["egg-select", "egg-reveal", "egg-pending"])
    byId(id).onchange = () => {
      pins.clearLayers();
      drawEggs();
    };
  byId("mystery-return").onclick = () => {
    pins.clearLayers();
    render();
    byId("map").scrollIntoView({ block: "center" });
  };
  root.ontoggle = () => {
    if (!root.open) pins.clearLayers();
  };
  return {
    draw,
    number(id) {
      return eggs.findIndex((p) => p[0] === id) + 1;
    },
    showEgg(id) {
      map.closePopup();
      pins.clearLayers();
      byId("egg-search").value = "";
      if (checked.has(id)) byId("egg-pending").checked = false;
      root.open = true;
      const list = byId("egg-select");
      list.closest("details").open = true;
      drawEggs();
      list.value = id;
      drawEggs();
      list.scrollIntoView({ block: "center" });
    },
    openRoute(id) {
      selected = id;
      root.open = true;
      draw();
      root.scrollIntoView({ block: "start" });
    },
    open(side) {
      selected = mysteryRoutes.find((r) => r.side === side).id;
      all =
        mysteryRoutes.find((r) => r.id === selected).chapter >
        (missions[state.cursor]?.chapter || 5);
      root.open = true;
      draw();
      root.scrollIntoView({ block: "start" });
    },
  };
})();
