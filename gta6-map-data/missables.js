// "before" warns on the preceding card as well. "during" permits entry into the mission.
const cutoffSources = {
 kenton:'https://www.powerpyx.com/gta-6-all-kenton-sets-locations-search-the-dive-sites/',
 strangers:'https://playindex.gg/missions/strangers',
 walkthrough:'https://www.powerpyx.com/gta-6-full-walkthrough-all-missions/',
 route:'https://lootmapped.com/gta-6/walkthrough/missables/',
 guide:'https://www.strategyguides.app/guides/gta-6/gta-6-missables-by-chapter',
 gates:'https://gtanswers.com/guides/missables/',
 motel:'https://gta6sec.com/walkthrough/missables.html',
 veteran:'https://www.gtabase.com/gta-6/strangers/veteran-hunted',
 third:'https://gta6.house/guides/gta-6-chapter-3-missables-before-cartel-heist',
 gift:'https://gta6.house/library/activities/collect-felipes-gift',
 finale:'https://gtagameguide.com/gta-6/interactive-map/tasks/'
};
const cutoffs = [];
function deadline(start, end, when, source, entries) {
 for(const [id,title,action,poi,edition] of entries) cutoffs.push({id,title,action,poi,edition,start,end,when,source});
}
deadline('1-2','1-2','during','guide',[
 ['cash-trailer','Dinheiro de Brian','No acampamento, procure o dinheiro no trailer antes de embarcar no hidroavião.']
]);
deadline('1-3','1-11','before','guide',[
 ['repairs','Reparos na casa','Conserte a escada, o corrimão, o telhado e a parede do quarto. Pinte a parede antes de buscar Lucia.','safehouse-001']
]);
deadline('1-10','1-11','before','guide',[
 ['groceries','Compras para a chegada','Após terminar Feng Shui, pegue três produtos no Mini Mart de Key Lento. Leve a sacola para casa antes de buscar as roupas.'],
 ['flowers','Flores','Procure a banca de flores no sul de Key Lento após Feng Shui.'],
 ['haircut','Corte de cabelo','Passe no barbeiro com Jason antes de buscar Lucia.'],
 ['andy-clothes','Roupa de Lucia','Atenda a chamada desconhecida após Feng Shui e encontre Andy no Manatee’s Rest. Mantenha a sacola no porta-malas até a prisão.']
]);
deadline('1-10','1-11','before','route',[
 ['necklace','Colar da joalheria','Após Feng Shui, compre o colar de $475 no The Siren’s Chest antes de buscar Lucia.','smash-n-grab-001']
]);
deadline('1-7','1-20','before','route',[
 ['rum','Get Shirley’s Rum','Procure Shirley e entregue o rum. Volte a falar com ela para abrir o segundo favor.'],
 ['scooter','Steal the Scooter','Depois do rum, busque a scooter de Peggy e entregue-a dentro da casa de Shirley.'],
 ['mandy','Caixa de charutos','Depois de Pipework, procure a caixa no gramado da casa de Mandy antes da saída dos Keys.']
]);
deadline('1-14','1-20','before','guide',[
 ['balcony','Meditação na varanda','Durante Down to Earth e nas manhãs seguintes, confira o convite de Lucia na casa de Jason. Aceite assim que surgir.','safehouse-001']
]);
deadline('1-16','1-16','during','route',[
 ['yacht-glasses','Óculos para Lucia','Enquanto estiver no iate, converse com o casal no convés intermediário antes de sair.']
]);
deadline('1-16','1-17','before','route',[
 ['bell','Ring the Bell!','Confira a mensagem de Cal e encontre-o no Rusty Anchor antes de iniciar Swamped.']
]);
deadline('1-16','1-20','before','route',[
 ['clockout','Clock Out · tem horário','No dia seguinte a Day Release, aceite a ligação e busque Lucia no centro comunitário de Key Lento antes das 16h. O relógio do jogo pode vencer bem antes da próxima missão.']
]);
deadline('1-18','1-18','during','gates',[
 ['revolver','Revólver único de Donnie','Abra o porta-malas do carro vermelho e recolha a H&L .38 antes de destruir o veículo.']
]);
deadline('1-3','1-20','before','gates',[
 ['reading','Leituras da casa','Revise os livros e revistas sobre os móveis da casa antes de iniciar Tourist Trap.','safehouse-001'],
 ['savings','Dinheiro e garagem dos Keys','Confira o esconderijo e transfira a quantia que quiser preservar para Family Savings. A garagem do capítulo não acompanha a mudança.','safehouse-001'],
 ['enduro','Dinka Enduro','Use a moto de Jason enquanto a primeira garagem estiver acessível.','safehouse-001','ultimate'],
 ['kayak','Crest Kayak','Experimente o caiaque enquanto tiver acesso à casa de Key Lento.','safehouse-001','ultimate'],
 ['ganado','Ganado Retro Build','Confira a configuração exclusiva do Ganado antes da mudança de capítulo.',null,'ultimate']
]);
deadline('1-21','1-21','during','route',[
 ['andy-jacket','Jaqueta de Andy','Na saída da casa, chegue ao carro de Andy sem ser visto. Faça um save separado antes de Tourist Trap, quando ainda pode explorar livremente.']
]);
deadline('2-1','2-7','before','route',[
 ['ambulance','Ambulance Chaser','Retire a ambulância do motel antes de iniciar Slam Dunk.','safehouse-003']
]);
deadline('2-1','2-11','before','gates',[
 ['vicki','Carta Vicki','Confira o banheiro da recepção do Starlet Motel.','safehouse-003'],
 ['bryson','Carta Bryson Powers','Procure a carta na lavanderia do motel.','safehouse-003'],
 ['victor','Carta Victor Maravilla','Procure a carta sobre a geladeira na cozinha do motel.','safehouse-003']
]);
deadline('2-1','2-11','before','motel',[
 ['motel-reads','Leituras e afazeres no motel','Revise os impressos do quarto e os pedidos ainda ativos em Port Gellhorn antes de usar a porta do banheiro.','safehouse-003']
]);
deadline('2-9','2-11','before','veteran',[
 ['veteran','Veteran Hunted','Depois de Coffee Break, use Jason sozinho. Confira a mensagem de Bret e faça a caçada antes da mudança.']
]);
deadline('3-4','3-4','during','gates',[
 ['statue','Estátua de Halifax','Para abrir a continuação de Dubious Provenance, conserve a estátua na primeira parte. Salve antes da escolha.']
]);
deadline('3-4','3-26','before','gates',[
 ['halifax','Continuação de Dubious Provenance','Se guardou a estátua, faça a ligação opcional e conclua os trabalhos seguintes antes do golpe.']
]);
deadline('3-1','3-26','before','third',[
 ['growler','Pfister Growler rosa de Vanessa','No apartamento de Bayside, consulte o portátil. Passe por Auntie’s Place para obter a pista e busque o carro na garagem de Del Rio Boulevard antes de The Cartel Heist.','safehouse-007'],
 ['yago','Race Against Yago · tem prazo','Avance nos serviços de Yago. Quando a corrida aparecer com ampulheta, corra logo; a oferta expira durante o capítulo.']
]);
deadline('3-21','3-21','during','third',[
 ['monty','Pistola de Monty','Na sala das fotos, examine o chão e pegue a pistola 1992 antes de sair.']
]);
deadline('3-22','3-22','during','third',[
 ['gil','Kalinga .50 de Gil','No treino de cofres com Lucia, continue praticando após o objetivo obrigatório. Abra o cofre e retire a arma antes de encerrar a sessão.']
]);
deadline('3-24','3-24','during','guide',[
 ['red-bag','Bolsa vermelha de Boobie','Em Bricked Up, pegue a bolsa na ponta da mesa antes de deixar a sala.']
]);
deadline('3-1','3-26','before','motel',[
 ['bayside','Leituras do apartamento','Confira os dois impressos no apartamento de Bayside enquanto o interior está acessível.','safehouse-002']
]);
deadline('4-5','4-16','before','gift',[
 ['felipe','Bad Driver! · escolha que libera o carro','Faça Find Felipe antes de iniciar Power Play. Salve em outro slot antes da decisão. Para abrir mais uma atividade e receber o veículo, poupe Felipe.'],
 ['impaler','Declasse Impaler ’80','Depois de poupar Felipe, aguarde a mensagem dele e siga o marcador de Collect Felipe’s Gift para pegar o carro. Resolva antes de avançar por segurança.']
]);
deadline('4-5','4-24','before','gates',[
 ['eddie','Festa de Eddie · convite temporário','Quando Eddie convidar você, compareça com um personagem sozinho. Faça isso enquanto o convite estiver ativo.'],
 ['shayna','Buscar Shayna · chamada temporária','Com Lucia perto de Hamlet, atenda a ligação e vá buscá-la imediatamente.'],
 ['squalo','Lancha Shitzu Squalo','Experimente a embarcação em Washington Beach durante o capítulo 4.',null,'ultimate']
]);
deadline('4-23','4-23','during','guide',[
 ['francisco','LMG-6 de Francisco','Na etapa de Jason, examine o chão ao lado do caminhão acidentado. Pegue a arma antes de entrar na van de Andrea.']
]);
deadline('5-3','5-3','during','finale',[
 ['mattia','Trajeto opcional com Mattia','No elevador, aceite o pedido de Mattia para jogar a etapa de carro.']
]);
deadline('5-1','5-6','before','gates',[
 ['end-save','Save para escolhas incompatíveis','Confira os objetivos que quer levar ao desfecho e faça um save manual separado antes de confirmar a entrada no escritório de Abe. Escolha adiar se ainda faltar algo.']
]);
const gateLabels={'1-11':'buscar Lucia na prisão','1-17':'iniciar Swamped','1-20':'iniciar Tourist Trap','2-7':'iniciar Slam Dunk','2-11':'usar a porta do banheiro do Starlet Motel','3-26':'iniciar The Cartel Heist','4-16':'iniciar Power Play','4-24':'pegar o envelope na recepção do Y Hotel','5-6':'confirmar a entrada no escritório de Abe'};
function relevantCutoffs(cursor,ultimate){
 const current=missions[cursor];
 if(!current)return [];
 return cutoffs.filter(row=>{
  const start=missions.findIndex(m=>m.id===row.start),end=missions.findIndex(m=>m.id===row.end);
  return (!row.edition||ultimate)&&start<=cursor&&cursor<=end&&current.chapter===missions[start].chapter;
 }).map(row=>{
  const end=missions.findIndex(m=>m.id===row.end);
  return {...row,urgent:cursor>=end-(row.when==='before'?1:0)};
 });
}
