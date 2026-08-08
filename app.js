/* ==================== ESTADO ==================== */
const NIVEIS=[{x:0,n:'Curioso'},{x:100,n:'Aprendiz'},{x:250,n:'Contribuinte'},{x:500,n:'Gestor'},{x:900,n:'Especialista'}];
const BADGES=[
 {id:'b1',n:'Primeiro passo',d:'Concluir 1 módulo'},
 {id:'b2',n:'Trilha completa',d:'Concluir um percurso inteiro'},
 {id:'b3',n:'Calculista',d:'Usar 3 simuladores'},
 {id:'b4',n:'Enciclopedista',d:'Abrir 6 fichas de imposto'},
 {id:'b5',n:'Nota alta',d:'80% ou mais num quiz'},
 {id:'b6',n:'Especialista fiscal',d:'Chegar a 900 XP'}
];
let E={xp:0,feitos:[],sims:[],fichas:[],badges:[]};

/* Persistência portátil: usa a API de armazenamento quando existe,
   e cai para o armazenamento local do navegador quando o portal
   estiver alojado num servidor próprio. Falha em silêncio se
   nenhuma estiver disponível — o portal continua a funcionar. */
const Guardar={
  async ler(k){
    try{if(window.storage&&window.storage.get){const r=await window.storage.get(k);if(r&&r.value)return r.value;}}catch(e){}
    try{const v=window.localStorage.getItem(k);if(v)return v;}catch(e){}
    return null;
  },
  async escrever(k,v){
    try{if(window.storage&&window.storage.set){await window.storage.set(k,v);return true;}}catch(e){}
    try{window.localStorage.setItem(k,v);return true;}catch(e){}
    return false;
  }
};
async function carregar(){
  const r=await Guardar.ler('tributa:estado');
  if(r){try{E=Object.assign(E,JSON.parse(r));}catch(e){}}
  const m=await Guardar.ler('tributa:modo');
  if(m)setModo(+m);
  pintarXP();pintarBadges();pintarTrilhas();pintarModulos();
  simsAtivos=true;
}
async function gravar(){
  await Guardar.escrever('tributa:estado',JSON.stringify(E));
}
function addXP(n){E.xp+=n;pintarXP();gravar();}
function nivel(){let a=NIVEIS[0];for(const l of NIVEIS)if(E.xp>=l.x)a=l;return a;}
function pintarXP(){
  const l=nivel(),i=NIVEIS.indexOf(l),prox=NIVEIS[i+1];
  document.getElementById('lvlNome').textContent=l.n;
  document.getElementById('xpNum').textContent=E.xp;
  const pct=prox?((E.xp-l.x)/(prox.x-l.x))*100:100;
  document.getElementById('xpBar').style.width=Math.min(100,pct)+'%';
  if(E.xp>=900)ganhar('b6');
}
function ganhar(id){if(!E.badges.includes(id)){E.badges.push(id);pintarBadges();gravar();}}
function pintarBadges(){
  document.getElementById('badges').innerHTML=BADGES.map(b=>
    `<div class="badge ${E.badges.includes(b.id)?'on':''}"><b>${b.n}</b>${b.d}</div>`).join('');
}

/* ==================== UTILITÁRIOS ==================== */
const fmt=n=>new Intl.NumberFormat('pt-AO',{maximumFractionDigits:0}).format(Math.round(n));
const kz=n=>fmt(n)+' Kz';
const num=el=>{const v=parseFloat(String(el.value).replace(/[^\d,.-]/g,'').replace(/\s/g,'').replace(',','.'));return isNaN(v)?0:v;};
function moeda(el,cb){
  el.addEventListener('input',()=>{
    const p=el.selectionStart,antes=el.value.length;
    const v=String(el.value).replace(/[^\d]/g,'');
    el.value=v?fmt(parseInt(v,10)):'';
    const d=el.value.length-antes;
    try{el.setSelectionRange(Math.max(0,p+d),Math.max(0,p+d));}catch(e){}
    cb();
  });
}

/* ==================== IRT ==================== */
const IRT=[
 {ate:150000,taxa:0,fixa:0,inf:0,lbl:'Até 150.000'},
 {ate:200000,taxa:.16,fixa:12500,inf:150000,lbl:'150.001 a 200.000'},
 {ate:300000,taxa:.18,fixa:31250,inf:200000,lbl:'200.001 a 300.000'},
 {ate:500000,taxa:.19,fixa:49250,inf:300000,lbl:'300.001 a 500.000'},
 {ate:1000000,taxa:.20,fixa:87250,inf:500000,lbl:'500.001 a 1.000.000'},
 {ate:1500000,taxa:.21,fixa:187250,inf:1000000,lbl:'1.000.001 a 1.500.000'},
 {ate:2000000,taxa:.22,fixa:292250,inf:1500000,lbl:'1.500.001 a 2.000.000'},
 {ate:2500000,taxa:.23,fixa:402250,inf:2000000,lbl:'2.000.001 a 2.500.000'},
 {ate:5000000,taxa:.24,fixa:517250,inf:2500000,lbl:'2.500.001 a 5.000.000'},
 {ate:10000000,taxa:.245,fixa:1117250,inf:5000000,lbl:'5.000.001 a 10.000.000'},
 {ate:Infinity,taxa:.25,fixa:2342250,inf:10000000,lbl:'Acima de 10.000.000'}
];
function calcIRT(base){
  const e=IRT.find(b=>base<=b.ate);
  if(e.taxa===0)return{irt:0,esc:e};
  return{irt:e.fixa+(base-e.inf)*e.taxa,esc:e};
}

/* ==================== HERO ==================== */
const hs=document.getElementById('heroSal');
function hero(){
  const bruto=num(hs);
  const inss=bruto*.03;
  const base=Math.max(0,bruto-inss);
  const{irt}=calcIRT(base);
  const liq=bruto-inss-irt;
  const p=v=>bruto>0?(v/bruto*100):0;
  document.getElementById('heroSplit').innerHTML=
    `<div style="width:${p(liq)}%;background:var(--kwanza)">${p(liq)>13?Math.round(p(liq))+'%':''}</div>`+
    `<div style="width:${p(irt)}%;background:var(--ocre);color:var(--breu)">${p(irt)>9?Math.round(p(irt))+'%':''}</div>`+
    `<div style="width:${p(inss)}%;background:var(--selo)">${p(inss)>9?Math.round(p(inss))+'%':''}</div>`;
  document.getElementById('heroLeg').innerHTML=
    `<span><i style="background:var(--kwanza)"></i>Fica contigo <b>${kz(liq)}</b></span>`+
    `<span><i style="background:var(--ocre)"></i>IRT <b>${kz(irt)}</b></span>`+
    `<span><i style="background:var(--selo)"></i>INSS <b>${kz(inss)}</b></span>`;
}
moeda(hs,hero);hero();
document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>ir(b.dataset.ir));

/* ==================== NAVEGAÇÃO ==================== */
const ABAS=[['inicio','Início',1],['trilhas','Trilhas',1],['impostos','Impostos',1],['simuladores','Simuladores',1],['casos','Casos',2],['referencia','Referência',2],['calendario','Calendário',1],['quiz','Quiz',1],['glossario','Glossário',1]];
const nav=document.getElementById('nav');
nav.innerHTML=ABAS.map(([id,n,m])=>`<button data-aba="${id}" data-min="${m}">${n}</button>`).join('');
const IDS_ABA=ABAS.map(a=>a[0]);
function rotaAtual(){const h=location.hash.replace(/^#/,'');return IDS_ABA.includes(h)?h:'inicio';}
/* pistas de scroll: mostra o esbatimento do lado onde há mais abas escondidas */
function navFades(){
  const max=nav.scrollWidth-nav.clientWidth;
  nav.classList.toggle('fade-l',nav.scrollLeft>4);
  nav.classList.toggle('fade-r',nav.scrollLeft<max-4);
}
function ir(id,daRota){
  document.querySelectorAll('.painel').forEach(p=>p.classList.toggle('on',p.id==='p-'+id));
  document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.aba===id));
  const activa=nav.querySelector('button[aria-current="true"]');
  if(activa)activa.scrollIntoView({inline:'center',block:'nearest'});
  navFades();
  /* mantém o URL sincronizado para links partilháveis e botão voltar */
  if(!daRota&&('#'+id)!==location.hash)location.hash=id;
  window.scrollTo({top:0,behavior:'instant'});
}
nav.querySelectorAll('button').forEach(b=>b.onclick=()=>ir(b.dataset.aba));
nav.addEventListener('scroll',navFades,{passive:true});
window.addEventListener('resize',navFades);
window.addEventListener('hashchange',()=>ir(rotaAtual(),true));
ir(rotaAtual(),true);

/* ---------- voltar ao topo ---------- */
const btnTopo=document.getElementById('aoTopo');
btnTopo.onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
let topoTick=false;
window.addEventListener('scroll',()=>{
  if(topoTick)return;topoTick=true;
  requestAnimationFrame(()=>{btnTopo.classList.toggle('on',window.scrollY>600);topoTick=false;});
},{passive:true});

/* ==================== IMPOSTOS ==================== */
const IMPOSTOS=[
{
 sig:'IVA',val:'14%',nome:'Imposto sobre o Valor Acrescentado',cor:'#146F62',
 res:'O imposto que aparece em quase todas as facturas. Quem o suporta é o consumidor final; a empresa apenas o cobra, deduz o que suportou e entrega a diferença ao Estado.',
 quem:['Empresas e profissionais que transmitem bens ou prestam serviços em Angola','Importadores de mercadorias','Adquirentes de serviços a fornecedores não residentes (autoliquidação)'],
 base:'O valor da transmissão de bens, prestação de serviços ou importação, sem incluir o próprio imposto.',
 taxas:[['Taxa geral','14%'],['Taxa reduzida — equipamentos industriais importados ou transmitidos pelo fabricante, com aprovação da AGT','5%'],['Cabinda — importação e transmissão de bens','2%'],['Regime simplificado — sobre o volume de negócios efectivamente recebido, incluindo adiantamentos','7%'],['Regime simplificado — aquisição de serviços a prestadores não residentes','7% sobre o valor efectivamente pago'],['Exportações e operações isentas com direito a dedução','0%']],
 prazos:['Declaração periódica e pagamento até ao último dia do mês seguinte ao período de tributação','Regime simplificado: declaração simplificada mensal por via electrónica'],
 onde:'Portal do Contribuinte da AGT, por via electrónica.',
 pen:'Falta de entrega da declaração, entrega fora de prazo ou falta de pagamento geram multa e juros compensatórios. A retenção de imposto liquidado e não entregue pode configurar crime tributário.',
 extra:'<b>Regimes.</b> Volume de negócios ou operações de importação do exercício anterior abaixo de 25.000.000 Kz: regime de exclusão. De 25.000.000 a 350.000.000 Kz: regime simplificado. A partir de 350.000.000 Kz: regime geral. Ultrapassado um limiar, a alteração de regime deve ser comunicada até ao final do mês seguinte ao da importação ou da operação que a originou.<br><b>Novidades do OGE 2026.</b> Ficam isentas de IVA as transacções efectuadas através de plataformas de pagamento e transferências instantâneas móveis autorizadas pelo BNA. Passa a ser admissível, mediante solicitação do sujeito passivo e aprovação da AGT, o diferimento até 12 meses, sem acréscimos legais, do pagamento do IVA devido pela importação e transmissão de equipamentos industriais pelo fabricante.<br><b>Cativação.</b> O Estado, os seus serviços e organismos cativam 100% do IVA das facturas dos seus fornecedores. O BNA, os bancos comerciais, seguradoras, resseguradoras e operadoras de telecomunicações com título global unificado cativam 50%. O imposto cativo é entregue por quem cativa.<br><b>Duas regras que se esquecem.</b> A cativação deixou de ser aplicável nas operações realizadas entre entidades cativadoras — um banco a facturar a uma seguradora não cativa. E se o adquirente obrigado a cativar não o fizer, a responsabilidade pela entrega do imposto reverte para o emitente da factura.',
 lei:'Lei n.º 7/19, de 24 de Abril, com as alterações posteriores, incluindo a Lei n.º 14/23 e o OGE 2026.'
},
{
 sig:'II',val:'25%',nome:'Imposto Industrial',cor:'#23264F',
 res:'Incide sobre os lucros de qualquer actividade comercial ou industrial exercida em Angola, ainda que a título acidental. É o imposto sobre o rendimento das empresas.',
 quem:['Sociedades comerciais e civis sob forma comercial','Empresários em nome individual com actividade comercial ou industrial','Cooperativas, fundações, fundos autónomos e associações','Estabelecimentos estáveis de entidades não residentes'],
 base:'O lucro tributável: o resultado contabilístico do exercício corrigido pelos acréscimos e deduções fiscais previstos no Código.',
 taxas:[['Taxa geral','25%'],['Agricultura, aquicultura, apicultura, avicultura, pescas, silvicultura e pecuária','10%'],['Banca, seguros, operadoras de telecomunicações e empresas petrolíferas angolanas','35%'],['Retenção na fonte sobre prestação de serviços por entidades residentes','6,5%'],['Retenção na fonte sobre serviços de entidades não residentes','15%'],['Autoliquidação provisória sobre as vendas do 1.º semestre','2%']],
 prazos:['Regime Geral — Declaração Modelo 1 até 31 de Maio','Regime Simplificado — Declaração Modelo 2 até ao último dia útil de Abril','Pagamento provisório de 2% sobre as vendas do 1.º semestre — até ao último dia útil de Agosto','Retenções na fonte — entrega até ao final do mês seguinte'],
 onde:'Submissão obrigatoriamente electrónica, para os regimes geral e simplificado.',
 pen:'A entrega fora de prazo da declaração e a falta de pagamento originam multa e juros. A dedução de custos não documentados é desconsiderada e pode gerar tributação autónoma.',
 extra:'<b>Custos não dedutíveis mais frequentes.</b> Despesas sem documento válido, multas e coimas, o próprio Imposto Industrial, provisões não previstas na lei, donativos fora do regime do mecenato e encargos não relacionados com a actividade. Estes valores são acrescidos ao resultado contabilístico para apurar o lucro tributável.',
 lei:'Código do Imposto Industrial, com as alterações do OGE 2026.'
},
{
 sig:'IRT',val:'0–25%',nome:'Imposto sobre os Rendimentos do Trabalho',cor:'#9E1B48',
 res:'O imposto sobre o que se ganha a trabalhar — por conta de outrem ou por conta própria. É progressivo: quanto maior o rendimento, maior a taxa marginal.',
 quem:['Grupo A — trabalhadores por conta de outrem; o empregador retém e entrega','Grupo B — profissionais liberais, administradores e gerentes','Grupo C — trabalhadores independentes e pequenos operadores económicos'],
 base:'Grupo A: a remuneração global deduzida da contribuição obrigatória de 3% para a Segurança Social e das componentes não sujeitas a imposto.',
 taxas:[['Grupo A — até 150.000 Kz/mês','Isento'],['Grupo A — escalões progressivos, com parcela fixa por escalão','16% a 25%'],['Grupo B — retenção na fonte sobre serviços prestados','6,5%'],['Grupo C — facturação até 10.000.000 Kz em 2025, sobre vendas não sujeitas a retenção','6,5%'],['Grupo C — agricultura, silvicultura, pecuária e pescas com volume de negócios acima de 10.000.000 Kz','10%']],
 prazos:['Grupo A — retenção mensal pelo empregador e entrega até ao final do mês seguinte','Grupos B e C — declaração anual de rendimentos nos termos do Código'],
 onde:'Portal do Contribuinte da AGT. Existe simulador oficial em quiosqueagt.minfin.gov.ao.',
 pen:'A falta de entrega do imposto retido, ou a entrega de quantia inferior à descontada, é punida com multa igual ao imposto em falta — valor reduzido pelo OGE 2026, que antes correspondia ao dobro —, sem prejuízo de procedimento criminal em caso de crime tributário.',
 tabela:true,
 extra:'<b>Isenções.</b> Rendimentos mensais até 150.000 Kz; agentes de missões diplomáticas e consulares estrangeiras em regime de reciprocidade; pessoal estrangeiro ao serviço de organizações internacionais e ONG reconhecidas pela AGT; pessoas com deficiência e mutilados de guerra com grau de invalidez igual ou superior a 50%; antigos combatentes e veteranos da pátria.<br><b>Proibição relevante.</b> A empresa não pode assumir o encargo fiscal do trabalhador. Contratos de "líquido garantido" em que o imposto fica na esfera da empresa não são admitidos.',
 lei:'Código do IRT, com a tabela aprovada pela Lei n.º 14/25, de 30 de Dezembro (OGE 2026).'
},
{
 sig:'IAC',val:'10–15%',nome:'Imposto sobre a Aplicação de Capitais',cor:'#5B3E8C',
 res:'Tributa o rendimento que vem do capital e não do trabalho: juros, dividendos, royalties, mais-valias de títulos.',
 quem:['Titulares dos rendimentos de capitais','Na maioria dos casos, a entidade pagadora retém e entrega o imposto'],
 base:'O rendimento bruto recebido, pago ou colocado à disposição do titular.',
 taxas:[['Secção A — juros de capitais mutuados, rendimentos de contratos de crédito e de mora no pagamento','15%'],['Secção B — dividendos, royalties e restantes rendimentos de capitais','10%']],
 prazos:['Entrega pela entidade pagadora até ao final do mês seguinte ao do pagamento ou colocação à disposição'],
 onde:'Portal do Contribuinte da AGT.',
 pen:'Multa e juros pela falta de retenção ou de entrega do imposto retido.',
 extra:'<b>Mudança do OGE 2026.</b> Foi eliminada a taxa de 5% que se aplicava a determinados rendimentos, passando esses rendimentos a ser tributados a 10%. É uma alteração com impacto directo em juros, prémios de amortização e rendimentos de títulos.<br><b>Isenções.</b> Juros de instrumentos de fomento à poupança até 500.000 Kz, mediante aprovação prévia, e juros de contas poupança-habitação destinadas à aquisição de habitação própria e permanente.',
 lei:'Código do Imposto sobre a Aplicação de Capitais, com as alterações do OGE 2026.'
},
{
 sig:'IP',val:'0,5–25%',nome:'Imposto Predial',cor:'#A0761A',
 res:'Incide sobre imóveis — quer pela sua detenção, quer pelo rendimento das rendas, quer pela transmissão. Substituiu o antigo Imposto Predial Urbano e a Sisa.',
 quem:['Proprietários de prédios urbanos, rústicos e terrenos para construção','Titulares de usufruto, direito de superfície, domínio útil civil e comodato','Adquirentes, no caso das transmissões'],
 base:'O valor patrimonial do prédio, no caso da detenção; o valor das rendas, no caso do arrendamento; o valor de aquisição ou patrimonial, se superior, na transmissão.',
 taxas:[['Detenção de prédios urbanos — sobre o excedente de 5.000.000 Kz do valor patrimonial','0,5%'],['Terrenos para construção','0,6%'],['Prédios arrendados — sobre 60% da renda, o que dá 15% efectivos sobre a renda bruta','25%'],['Transmissão onerosa ou gratuita de imóveis','2%'],['Agravamento para prédios desocupados ou sem aproveitamento efectivo','+50%']],
 prazos:['Detenção — liquidação anual pelo sujeito passivo até 31 de Dezembro do ano a que respeita','Arrendamento — retenção na fonte pelo inquilino com contabilidade organizada, ou pagamento pelo senhorio','Transmissão — pagamento antes da escritura'],
 onde:'Repartição Fiscal competente ou Portal do Contribuinte.',
 pen:'Multa e juros de mora. Nas transmissões, sem prova do pagamento o notário não pode celebrar a escritura.',
 extra:'<b>Alívio do OGE 2026.</b> A taxa aplicável às transmissões de imóveis para fins habitacionais de valor superior a 40 milhões e até 100 milhões de Kz é reduzida em 50%.<br><b>Presunção de despesas.</b> No arrendamento, a lei assume que 40% da renda cobre manutenção, conservação, condomínio, limpeza, pessoal e seguros. Só os restantes 60% são tributados.',
 lei:'Lei n.º 20/20, de 9 de Julho (Código do Imposto Predial), com as alterações do OGE 2026.'
},
{
 sig:'IS',val:'variável',nome:'Imposto de Selo',cor:'#2C5A87',
 res:'Um imposto antigo e transversal: aplica-se a actos, contratos, documentos e operações listados numa tabela anexa ao Código, cada um com a sua taxa ou valor fixo.',
 quem:['As partes nos actos e contratos sujeitos, nos termos da tabela','Instituições financeiras, seguradoras e empresas, em várias verbas'],
 base:'Depende da verba: o valor do contrato, do crédito, do prémio de seguro ou do recibo, ou um valor fixo por documento.',
 taxas:[['Recibo de quitação sobre operações isentas de IVA — verba 23.3','7%'],['Recibo de quitação — transporte aéreo internacional de passageiros e locação de imóveis','1%'],['Contratos de compra e venda de imóveis','0,3%'],['Financiamentos, garantias, seguros e outras verbas','conforme tabela anexa']],
 prazos:['Liquidação e entrega em regra até ao último dia útil do mês seguinte ao do acto ou recebimento'],
 onde:'Portal do Contribuinte da AGT.',
 pen:'Multa por falta de liquidação e de entrega, acrescida de juros.',
 extra:'<b>Ponto de atenção.</b> Os sujeitos passivos do regime geral que pratiquem operações exclusivamente isentas sem direito a dedução, e os do regime simplificado que pratiquem operações isentas, ficam obrigados ao Imposto de Selo sobre o recibo de quitação à taxa de 7% (verba 23.3). Exceptuam-se o transporte aéreo internacional de passageiros e a locação de imóveis, que se mantêm em 1%.<br><b>Compensação parcial.</b> O Imposto de Selo pago nestes termos é custo fiscalmente aceite em sede de imposto sobre o rendimento.<br><b>Atenção às fontes antigas.</b> Até ao OGE 2023 a taxa desta verba era de 1%, e muitos materiais em circulação continuam a citar esse valor.',
 lei:'Código do Imposto de Selo e tabela anexa.'
},
{
 sig:'IEC',val:'2–50%',nome:'Imposto Especial de Consumo',cor:'#8A3A22',
 res:'Um imposto adicional ao IVA sobre produtos que o Estado quer desincentivar ou taxar mais pesadamente: álcool, tabaco, veículos, produtos de luxo e alguns bens com impacto ambiental.',
 quem:['Produtores nacionais dos bens sujeitos','Importadores desses bens','Arrematantes em vendas judiciais ou administrativas'],
 base:'O valor aduaneiro acrescido dos direitos, na importação; o preço de venda à saída da fábrica, na produção nacional.',
 taxas:[['Bebidas alcoólicas, tabaco, produtos de luxo, veículos e outros bens listados','2% a 50%, conforme a tabela anexa']],
 prazos:['Produção nacional — liquidação e pagamento mensal, até ao último dia do mês seguinte','Importação — pagamento no acto do desalfandegamento'],
 onde:'AGT — serviços aduaneiros ou Portal do Contribuinte.',
 pen:'Multa, juros e, nas mercadorias importadas, possível apreensão.',
 extra:'<b>Cuidado com o efeito cascata.</b> O IEC integra a base tributável do IVA na importação, ou seja, o IVA é calculado já sobre o valor com IEC incluído.',
 lei:'Código do Imposto Especial de Consumo e tabela anexa.'
},
{
 sig:'INSS',val:'11%',nome:'Contribuição para a Segurança Social',cor:'#146F62',
 res:'Não é um imposto, é uma contribuição — mas sai da folha de salários todos os meses e financia pensões, subsídios de doença, maternidade e prestações familiares.',
 quem:['Trabalhadores por conta de outrem, com 3% do rendimento','Entidades empregadoras, com 8% do rendimento','Trabalhadores independentes, em regime próprio'],
 base:'A remuneração mensal total do trabalhador.',
 taxas:[['Trabalhador — descontado do salário','3%'],['Entidade empregadora — encargo da empresa','8%'],['Total sobre a folha','11%']],
 prazos:['Entrega até ao dia 10 do mês seguinte àquele a que respeitam as remunerações'],
 onde:'Instituto Nacional de Segurança Social — INSS.',
 pen:'Juros de mora e, em caso de retenção não entregue, responsabilidade acrescida dos gerentes e administradores.',
 extra:'<b>Interacção com o IRT.</b> Os 3% do trabalhador são dedutíveis para efeito de apuramento da matéria colectável do IRT. Os 8% da empresa são custo fiscalmente aceite em Imposto Industrial.',
 lei:'Legislação da protecção social obrigatória.'
},
{
 sig:'IVM',val:'anual',nome:'Imposto sobre Veículos Motorizados',cor:'#4A5D3A',
 res:'Imposto anual devido pela propriedade de veículos motorizados matriculados ou em circulação em Angola, calculado por escalões de cilindrada, tipo e idade.',
 quem:['Proprietários de veículos, e agora também de embarcações, nos termos das novas regras'],
 base:'Cilindrada, tipo de veículo, ano de fabrico e, no caso de embarcações, as regras próprias introduzidas pelo OGE 2026.',
 taxas:[['Motociclos e triciclos','escalão mais baixo da tabela'],['Ligeiros de passageiros e mistos','por cilindrada e idade'],['Pesados, embarcações e aeronaves','tabela específica']],
 prazos:['Pagamento durante o primeiro trimestre de cada ano, em regra até 30 de Junho conforme regulamentação anual'],
 onde:'Repartição Fiscal ou Portal do Contribuinte.',
 pen:'Multa e impedimento de actos como inspecção e transferência de propriedade.',
 extra:'<b>Novidade do OGE 2026.</b> Foram criadas regras próprias para a determinação do imposto aplicável às embarcações, que antes não tinham enquadramento específico.',
 lei:'Código do Imposto sobre Veículos Motorizados, com as alterações do OGE 2026.'
},
{
 sig:'DA',val:'5%+',nome:'Direitos Aduaneiros',cor:'#9E1B48',
 res:'O que se paga para trazer mercadoria para dentro de Angola. Não é um imposto único: é uma pauta com milhares de posições, cada uma com a sua taxa.',
 quem:['Importadores de mercadorias','Exportadores, nos casos previstos na Pauta'],
 base:'O valor aduaneiro da mercadoria — preço, transporte e seguro até à fronteira.',
 taxas:[['Taxa mínima de direitos aduaneiros para o exercício de 2026','5%'],['Tecidos de algodão','25%'],['Arroz em embalagens de peso inferior a 10 kg','30%'],['Restantes posições','conforme Pauta Aduaneira']],
 prazos:['Pagamento no desalfandegamento, antes do levantamento da mercadoria'],
 onde:'Serviços aduaneiros da AGT.',
 pen:'Multa, agravamento de direitos e apreensão da mercadoria em caso de declaração falsa.',
 extra:'<b>Excepções à taxa mínima.</b> Ficam de fora as mercadorias livres de impostos, as que beneficiem de benefícios fiscais e as importadas pelo Estado. O OGE 2026 também alterou direitos sobre vários produtos alimentares e matérias-primas.',
 lei:'Pauta Aduaneira e Lei n.º 14/25, de 30 de Dezembro (OGE 2026).'
},
{
 sig:'CEOC',val:'10%',nome:'Contribuição Especial sobre Operações Cambiais',cor:'#5B3E8C',
 res:'Incide sobre transferências para o exterior no âmbito de contratos de prestação de serviços, assistência técnica, consultoria e gestão, operações de capitais e transferências unilaterais. Foi reposta no sistema fiscal pelo OGE 2024 e mantém-se em vigor.',
 quem:['Pessoas colectivas com sede em território nacional que requeiram a transferência','Pessoas singulares com domicílio em território nacional','A instituição financeira que executa a operação intervém na cobrança'],
 base:'O montante em moeda nacional objecto da transferência, independentemente da moeda utilizada na operação.',
 taxas:[['Pessoas colectivas','10%'],['Pessoas singulares, incluindo as que exercem actividade comercial','2,5%']],
 prazos:['A obrigação considera-se constituída no momento da realização da transferência'],
 onde:'Cobrada por intermédio da instituição financeira que executa a operação cambial.',
 pen:'Sem o pagamento da contribuição a transferência não é executada, o que na prática bloqueia o pagamento ao fornecedor estrangeiro.',
 extra:'<b>Exclusões do âmbito.</b> Transferências destinadas a despesas de saúde e de educação, desde que efectuadas directamente para as contas bancárias das instituições de saúde ou de ensino; transferências de dividendos e devoluções de capitais mutuados, incluindo os respectivos juros.<br><b>Isenções subjectivas.</b> O Estado e os seus órgãos, estabelecimentos e organismos, com excepção das empresas públicas; sociedades diamantíferas; sociedades investidoras petrolíferas.<br><b>Efeito acumulado.</b> Num pagamento de serviços ao exterior, a CEOC soma-se à retenção na fonte de 15% e ao IVA autoliquidado. É por isso que um contrato internacional é uma decisão de estrutura e de qualificação, e não apenas de preço.',
 lei:'Reposta pela lei do OGE 2024 e sucessivamente renovada pelas normas transitórias dos orçamentos seguintes, mantendo-se em vigor ao abrigo da lei do OGE 2026. Antecedente: Decreto Legislativo Presidencial n.º 2/15, de 29 de Junho.'
},
{
 sig:'PET',val:'regime próprio',nome:'Tributação das Actividades Petrolíferas',cor:'#23264F',
 res:'O sector petrolífero não se rege pelos códigos gerais. Tem lei própria e, sobretudo, condições fixadas nos contratos de concessão e de partilha de produção — que são a primeira fonte a consultar.',
 quem:['Concessionária nacional e suas associadas','Sociedades investidoras petrolíferas','Prestadores de serviços ao sector, no seu próprio enquadramento'],
 base:'O rendimento apurado segundo regras próprias de recuperação de custos, com limites contratuais, e o valor da produção, conforme a figura tributária.',
 taxas:[['Imposto sobre o Rendimento do Petróleo','Taxas substancialmente superiores à taxa geral do Imposto Industrial, variáveis conforme o tipo de contrato'],['Imposto sobre a Produção do Petróleo','Sobre o valor da produção, nos termos legais e contratuais'],['Imposto de Transacção do Petróleo','Aplicável nos regimes em que esteja previsto'],['Taxa de Superfície','Por quilómetro quadrado de área concessionada, valor anual']],
 prazos:['Nos termos da lei do sector e do contrato aplicável, com obrigações declarativas próprias'],
 onde:'AGT, com acompanhamento dedicado a grandes contribuintes do sector.',
 pen:'Além do regime sancionatório geral, aplicam-se as consequências contratuais previstas na concessão.',
 extra:'<b>O que é diferente.</b> As regras de dedutibilidade, de amortização e de recuperação de custos são próprias e definidas em boa parte por via contratual, com limites de recuperação por período. A qualificação de um custo como recuperável ou não recuperável tem impacto directo na partilha da produção, e não apenas no imposto.<br><b>Para quem presta serviços ao sector.</b> A empresa prestadora é tributada pelas regras gerais, mas o cliente é frequentemente agente cativador de IVA e tem exigências documentais acrescidas. O ciclo de recebimento e o tratamento cambial devem ser planeados em conjunto com o fiscal.',
 lei:'Lei da Tributação das Actividades Petrolíferas e legislação complementar, conjugadas com os contratos de concessão e de partilha de produção.'
},
{
 sig:'MIN',val:'2% a 5%',nome:'Tributação da Actividade Mineira',cor:'#4A5D3A',
 res:'A par do Imposto Industrial, quem extrai recursos minerais paga um imposto sobre o valor do que extrai, com taxa que varia consoante a categoria do mineral.',
 quem:['Titulares de direitos mineiros de prospecção, exploração e produção','Sociedades de comercialização, nos termos aplicáveis'],
 base:'O valor dos recursos minerais extraídos, apurado nos termos do Código Mineiro.',
 taxas:[['Pedras e metais preciosos','Escalão superior da tabela, até 5%'],['Minerais metálicos e semipreciosos','Escalão intermédio'],['Materiais de construção e minerais de uso corrente','Escalão inferior, a partir de 2%'],['Imposto Industrial sobre o lucro da actividade','25%']],
 prazos:['Nos termos do Código Mineiro e do título mineiro atribuído'],
 onde:'AGT e entidade de tutela do sector mineiro.',
 pen:'Além do regime sancionatório tributário, risco de suspensão ou caducidade do título mineiro.',
 extra:'<b>Encargos associados.</b> Ao imposto sobre os recursos somam-se contribuições para o desenvolvimento local da comunidade onde decorre a exploração, previstas no título, e obrigações de reposição ambiental que têm tratamento contabilístico e fiscal próprio.<br><b>Ponto de atenção.</b> A base do imposto é o valor do mineral extraído, não o lucro. Uma exploração pode ter prejuízo e continuar a dever imposto sobre os recursos, o que altera completamente a análise de viabilidade de um projecto.',
 lei:'Código Mineiro e legislação complementar do sector.'
},
{
 sig:'RF',val:'6,5%',nome:'Retenção na Fonte sobre Serviços',cor:'#3F4A6B',
 res:'Não é um imposto autónomo: é a forma de cobrar o Imposto Industrial e o IRT antecipadamente, no momento em que o serviço é pago. Quem paga retém e entrega ao Estado.',
 quem:['Entidades com contabilidade organizada que pagam serviços','O prestador suporta o imposto; o pagador é responsável pela entrega'],
 base:'O valor do serviço facturado, sem IVA.',
 taxas:[['Serviços prestados por entidades residentes','6,5%'],['Serviços prestados por entidades não residentes sem estabelecimento estável','15%'],['Rendimentos do Grupo B do IRT','6,5%']],
 prazos:['Entrega até ao final do mês seguinte ao do pagamento'],
 onde:'Portal do Contribuinte da AGT.',
 pen:'Quem devia reter e não reteve responde pelo imposto em falta, com multa e juros — mesmo que o prestador já o tenha pago.',
 extra:'<b>Erro comum.</b> Muitas empresas pagam a factura pelo valor total e só depois percebem que deviam ter retido 6,5%. A responsabilidade é do pagador, e recuperar o valor junto do prestador nem sempre é possível. Vale a pena verificar sempre antes de pagar.',
 lei:'Código do Imposto Industrial e Código do IRT.'
}];

document.getElementById('selos').innerHTML=IMPOSTOS.map((t,i)=>
 `<button class="selo" data-i="${i}" style="--c:${t.cor}">
   <div class="sg">AO ${String(i+1).padStart(2,'0')} · ${t.sig} · REPÚBLICA DE ANGOLA</div>
   <div class="val">${t.val}</div>
   <div class="nm">${t.nome}</div>
   <div class="fio" style="background:${t.cor}"></div>
  </button>`).join('');

document.querySelectorAll('.selo').forEach(b=>b.onclick=()=>abrirFicha(+b.dataset.i));

function abrirFicha(i){
  const t=IMPOSTOS[i];
  if(!E.fichas.includes(i)){E.fichas.push(i);addXP(5);if(E.fichas.length>=6)ganhar('b4');}
  document.getElementById('ficha').innerHTML=`
   <div class="ficha">
    <div class="topo" style="background:${t.cor}">
     <div class="eyebrow">Ficha · ${t.sig}</div>
     <h3>${t.nome}</h3><p>${t.res}</p>
    </div>
    <div class="linhas">
     <div><h4>Quem paga</h4><ul>${t.quem.map(x=>`<li>${x}</li>`).join('')}</ul></div>
     <div><h4>Sobre o quê incide</h4><p>${t.base}</p></div>
     ${(DEEP[t.sig]&&DEEP[t.sig].fg)?`<div style="grid-column:1/-1" data-min="2"><h4>Facto gerador e exigibilidade</h4><p>${DEEP[t.sig].fg}</p></div>`:''}
     ${(DEEP[t.sig]&&DEEP[t.sig].is)?`<div style="grid-column:1/-1"><h4>Isenções e exclusões</h4><ul>${DEEP[t.sig].is.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
     <div style="grid-column:1/-1">
      <h4>Taxas</h4>
      <table class="tx"><tbody>${t.taxas.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>
      ${t.tabela?`<h4 style="margin-top:22px">Tabela do IRT — Grupo A, em vigor</h4>
      <table class="tx"><thead><tr><th>Rendimento mensal (Kz)</th><th>Parcela fixa</th><th>Taxa</th></tr></thead><tbody>
      ${IRT.map(e=>`<tr><td>${e.lbl}</td><td style="text-align:left;font-family:var(--mono)">${e.fixa?fmt(e.fixa):'—'}</td><td>${e.taxa?(e.taxa*100).toString().replace('.',',')+'%':'Isento'}</td></tr>`).join('')}
      </tbody></table>
      <p class="nota">Fórmula: imposto = parcela fixa + (rendimento − limite inferior do escalão) × taxa do escalão.</p>`:''}
     </div>
     <div><h4>Prazos</h4><ul>${t.prazos.map(x=>`<li>${x}</li>`).join('')}</ul></div>
     <div><h4>Onde se entrega</h4><p>${t.onde}</p></div>
     <div><h4>Se falhares</h4><p>${t.pen}</p></div>
     ${(DEEP[t.sig]&&DEEP[t.sig].er)?`<div style="grid-column:1/-1" data-min="2"><h4>Erros frequentes</h4><ul>${DEEP[t.sig].er.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
     <div style="grid-column:1/-1"><h4>A saber</h4><p>${t.extra}</p></div>
     ${(EXTRA[t.sig]&&EXTRA[t.sig].ac)?`<div style="grid-column:1/-1" data-min="2"><h4>Obrigações acessórias</h4><ul>${EXTRA[t.sig].ac.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
     ${(EXTRA[t.sig]&&EXTRA[t.sig].cb)?`<div style="grid-column:1/-1" data-min="3"><h4>Contabilização</h4><div class="lanc">${EXTRA[t.sig].cb}</div></div>`:''}
     ${(EXTRA[t.sig]&&EXTRA[t.sig].tc)?`<div style="grid-column:1/-1" data-min="3"><h4>Notas técnicas</h4><p>${EXTRA[t.sig].tc}</p></div>`:''}
     <div style="grid-column:1/-1;background:var(--papel2)"><h4>Base legal</h4><p>${t.lei}</p></div>
    </div>
   </div>`;
  document.getElementById('ficha').scrollIntoView({behavior:'smooth',block:'start'});
}

/* ==================== TRILHAS ==================== */
const TRILHAS=[
{
 nome:'Curioso & estudante',sub:'Do zero · 5 módulos',
 mods:[
 {t:'O que é, afinal, um imposto?',min:'4 min',
  c:`<p>Um imposto é uma prestação obrigatória, em dinheiro, que o Estado exige a quem se encontra numa situação prevista na lei — e sem contrapartida directa. É essa última parte que confunde toda a gente: quando pagas uma taxa de emissão de bilhete de identidade, recebes o documento em troca. Quando pagas IVA numa garrafa de água, não recebes nada de específico em troca. O dinheiro vai para um bolo comum que financia estradas, escolas, hospitais e salários da função pública.</p>
  <p>Três características definem o imposto e distinguem-no de tudo o resto: é <b>unilateral</b> (não há contrapartida individualizada), é <b>coercivo</b> (não é opcional) e nasce da <b>lei</b> — em Angola, nenhum imposto pode ser criado ou aumentado senão por lei aprovada pela Assembleia Nacional. Este último ponto chama-se princípio da legalidade tributária e é uma garantia do contribuinte, não do Estado.</p>
  <p>Há ainda duas figuras vizinhas que convém não confundir. A <b>taxa</b> tem contrapartida directa: pagas e recebes um serviço específico. A <b>contribuição</b>, como a da Segurança Social, dá direito a prestações futuras — pensão, subsídio de doença, maternidade.</p>`,
  k:['Imposto: obrigatório, sem contrapartida directa, criado por lei','Taxa: há contrapartida específica e imediata','Contribuição: dá direito a prestações futuras','Nenhum imposto existe em Angola sem lei que o crie'],
  q:{p:'Pagas 5.000 Kz à Conservatória para emitir uma certidão. Isto é um imposto?',o:['Sim, porque é pago ao Estado','Não, é uma taxa — há contrapartida directa','Sim, porque é obrigatório','Não, é uma contribuição social'],r:1,
   e:'É uma taxa. O elemento decisivo não é para quem pagas, é se recebes algo específico em troca. Aqui recebes a certidão. No imposto, o dinheiro entra num bolo comum sem contrapartida individualizada.'}},

 {t:'Como o Estado angolano se financia',min:'5 min',
  c:`<p>Todos os anos, o Governo apresenta e a Assembleia Nacional aprova o <b>Orçamento Geral do Estado</b> — o OGE. É a lei que fixa quanto o Estado espera arrecadar e em que vai gastar. É também nessa lei que aparecem, quase sempre, as alterações fiscais do ano: foi o OGE 2026, aprovado pela Lei n.º 14/25, que elevou a isenção do IRT de 100.000 para 150.000 Kz.</p>
  <p>A receita angolana divide-se em duas grandes famílias. A <b>receita petrolífera</b> vem da tributação do sector do petróleo e do gás e é a mais volátil: depende do preço do barril nos mercados internacionais, que Angola não controla. A <b>receita não petrolífera</b> vem de tudo o resto — IVA, Imposto Industrial, IRT, direitos aduaneiros. Alargar esta segunda família é o objectivo declarado da política fiscal angolana há mais de uma década, precisamente porque reduz a exposição ao preço do petróleo.</p>
  <p>Quem cobra é a <b>Administração Geral Tributária</b>, a AGT, resultante da fusão dos antigos serviços de impostos e das alfândegas. É a AGT que emite o NIF, recebe as declarações, fiscaliza e cobra — incluindo na fronteira.</p>`,
  k:['O OGE é aprovado anualmente por lei e é onde entram as alterações fiscais','Receita petrolífera é volátil; a não petrolífera é o objectivo de crescimento','A AGT concentra impostos internos e alfândegas','O OGE 2026 é a Lei n.º 14/25, de 30 de Dezembro'],
  q:{p:'Porque é que o Estado angolano procura aumentar a receita não petrolífera?',o:['Porque o petróleo já não é exportado','Para reduzir a dependência de um preço que não controla','Porque a lei internacional o obriga','Para eliminar o IVA'],r:1,
   e:'A receita petrolífera oscila com o preço internacional do barril, que é fixado fora de Angola. Uma base tributária interna mais larga torna o orçamento mais previsível e menos exposto a choques externos.'}},

 {t:'Directos e indirectos: as duas famílias',min:'4 min',
  c:`<p>A divisão mais útil para arrumar a cabeça é esta: os impostos <b>directos</b> incidem sobre o que ganhas ou possuis, e é a própria pessoa ou empresa que os suporta. Em Angola: o IRT sobre o trabalho, o Imposto Industrial sobre o lucro das empresas, o IAC sobre rendimentos de capital, o Imposto Predial sobre imóveis.</p>
  <p>Os impostos <b>indirectos</b> incidem sobre o consumo e transmitem-se ao longo da cadeia até ao consumidor final. O IVA é o exemplo perfeito: a loja cobra-o ao cliente, deduz o que suportou nas compras e entrega a diferença. A loja não empobrece com o IVA — apenas o transporta. Quem o suporta de verdade é quem está no fim da cadeia e não pode deduzir nada: tu, no supermercado. Pertencem também a esta família o Imposto Especial de Consumo, o Imposto de Selo e os direitos aduaneiros.</p>
  <p>Esta distinção tem uma consequência prática importante: os impostos directos podem ser <b>progressivos</b> — taxa maior para rendimento maior, como no IRT. Os indirectos são em regra <b>proporcionais</b>, e por isso pesam relativamente mais em quem ganha menos, já que quem tem rendimentos baixos gasta em consumo uma fatia maior do que ganha.</p>`,
  k:['Directos: incidem sobre rendimento e património — IRT, II, IAC, IP','Indirectos: incidem sobre consumo — IVA, IEC, Selo, direitos aduaneiros','No IVA a empresa é cobradora, não contribuinte final','Progressividade só é possível nos impostos directos'],
  q:{p:'Uma loja cobra 14% de IVA ao cliente. Quem suporta esse imposto?',o:['A loja, que o entrega ao Estado','O cliente final, que não pode deduzir','O fornecedor da loja','É repartido entre os três'],r:1,
   e:'A loja liquida, deduz o IVA das suas compras e entrega a diferença — para ela o imposto é neutro. Quem suporta o custo efectivo é o consumidor final, o único elo da cadeia sem direito a dedução.'}},

 {t:'O NIF e a ideia de contribuinte',min:'4 min',
  c:`<p>O <b>Número de Identificação Fiscal</b> é a matrícula de qualquer pessoa ou entidade perante a administração tributária. Para as pessoas singulares angolanas corresponde ao número do bilhete de identidade. Para as empresas, é atribuído no acto de constituição e passa a acompanhar todos os actos da vida da sociedade.</p>
  <p>Sem NIF não se emite factura válida, não se abre conta bancária empresarial, não se assina contrato com o Estado nem se importa mercadoria. Nas facturas, o NIF do adquirente é o que permite a este deduzir IVA e aceitar o custo em Imposto Industrial — uma factura sem NIF do cliente é, para efeitos fiscais, quase um papel em branco.</p>
  <p>Ser <b>contribuinte</b> não é o mesmo que pagar imposto. É estar registado e sujeito a obrigações — declarativas e de pagamento. Uma empresa sem actividade num ano continua obrigada a declarar, ainda que declare zero. O silêncio não é neutro: gera presunções e multas.</p>`,
  k:['NIF é obrigatório para qualquer acto fiscalmente relevante','Factura sem NIF do adquirente compromete a dedução e o custo','Obrigação declarativa existe mesmo sem actividade','Cadastro desactualizado gera notificações não recebidas e multas'],
  q:{p:'Uma empresa não teve qualquer actividade durante o ano. O que deve fazer?',o:['Nada, porque não houve receita','Entregar na mesma as declarações, ainda que a zero','Pedir a suspensão automática do NIF','Esperar por notificação da AGT'],r:1,
   e:'A obrigação declarativa é autónoma da obrigação de pagar. Não declarar, mesmo sem actividade, gera multa e pode levar a que a AGT fixe oficiosamente a matéria colectável por métodos indirectos.'}},

 {t:'Onde a fiscalidade te toca todos os dias',min:'4 min',
  c:`<p>Vale a pena seguir um dia normal. De manhã, o recibo de vencimento mostra duas linhas de desconto: <b>INSS</b>, 3% da remuneração, e <b>IRT</b>, calculado sobre o que sobra depois desse desconto. Se ganhas até 150.000 Kz por mês, a segunda linha vai a zero.</p>
  <p>Ao almoço, a factura do restaurante traz <b>IVA</b> a 14% destacado. À tarde, se carregares combustível ou comprares uma bebida alcoólica, além do IVA há <b>Imposto Especial de Consumo</b> já incluído no preço — nesse caso o IVA foi calculado sobre um valor que já continha o IEC.</p>
  <p>Se pagas renda de casa, o senhorio deve <b>Imposto Predial</b> sobre 60% dessa renda. Se tens uma poupança que rende juros, o banco retém <b>IAC</b> antes de te creditar. Se tens carro, há <b>IVM</b> uma vez por ano. E se compraste algo importado, os <b>direitos aduaneiros</b> já estavam dentro do preço muito antes de chegares à loja.</p>
  <p>Nada disto é opcional e quase nada disto é visível. É por isso que compreender o sistema muda a forma como lês um recibo, negoceias um salário ou fixas o preço de um produto.</p>`,
  k:['Recibo de vencimento: INSS 3% e depois IRT sobre o remanescente','Factura de consumo: IVA a 14% destacado','Bens especiais acumulam IEC dentro do preço, antes do IVA','Renda, juros, veículo e importação têm cada um o seu imposto'],
  q:{p:'Numa garrafa de bebida alcoólica importada, qual é a ordem correcta?',o:['IVA primeiro, IEC depois','Direitos aduaneiros e IEC entram no valor sobre o qual se calcula o IVA','Só se paga IVA','IEC substitui o IVA'],r:1,
   e:'Na importação, o valor aduaneiro é acrescido dos direitos e do IEC, e é sobre esse total que incide o IVA. Por isso os bens sujeitos a IEC ficam proporcionalmente mais caros do que a soma simples das taxas sugere.'}}
]},
{
 nome:'Empreendedor',sub:'Primeira empresa · 6 módulos',
 mods:[
 {t:'Abrir o negócio: os primeiros actos fiscais',min:'5 min',
  c:`<p>Antes de facturar o primeiro kwanza, há uma sequência a cumprir. Constituir a sociedade ou registar-se como empresário em nome individual. Obter o <b>NIF</b>. Fazer a <b>declaração de início de actividade</b> junto da AGT, indicando o objecto, o local, a data de início e a previsão de volume de negócios — é esta previsão que determina, à partida, o teu enquadramento em IVA.</p>
  <p>Depois vem o licenciamento próprio da actividade — comercial, industrial, de restauração, de transportes — que não é fiscal mas condiciona a legalidade da operação. E vem o <b>software de facturação certificado pela AGT</b>: em Angola, as facturas devem ser emitidas por programa validado, que comunica os documentos à administração tributária. Facturar em Word ou Excel deixou de ser aceitável.</p>
  <p>Um erro caro e frequente: começar a operar e só depois tratar do enquadramento. As obrigações nascem com o início efectivo da actividade, não com o dia em que decidiste organizá-la. Quem factura três meses antes de declarar início de actividade acumula três meses de infracções.</p>`,
  k:['Sequência: constituição → NIF → declaração de início de actividade → licenciamento','A previsão de volume de negócios determina o regime de IVA inicial','Facturação exige software certificado pela AGT','As obrigações nascem com o início efectivo, não com o registo'],
  q:{p:'Qual destes determina, logo à partida, o teu regime de IVA?',o:['O número de sócios','A previsão de volume de negócios na declaração de início','O capital social','O sector de actividade'],r:1,
   e:'É o volume de negócios — previsto no primeiro ano, e efectivo do ano anterior daí em diante — que define se ficas no regime de exclusão, no simplificado ou no geral. O capital social e o número de sócios são irrelevantes para este efeito.'}},

 {t:'Escolher — ou descobrir — o teu regime',min:'6 min',
  c:`<p>Em Angola há dois eixos de enquadramento que funcionam em paralelo: o do <b>IVA</b> e o do <b>Imposto Industrial</b>.</p>
  <p>No IVA, os limiares são de volume de negócios ou de operações de importação do exercício anterior. Abaixo de <b>25 milhões de Kz</b>, aplica-se o <b>regime de exclusão</b>: não liquidas IVA e não o deduzes. Entre <b>25 e 350 milhões</b>, o <b>regime simplificado</b>: não cobras IVA na factura ao cliente, pagas 7% sobre o volume de negócios efectivamente recebido e podes deduzir apenas 10% do IVA suportado em compras a fornecedores do regime geral — os restantes 90% viram custo dedutível em Imposto Industrial. A partir de <b>350 milhões</b>, o <b>regime geral</b>, com liquidação, dedução e apuramento completos.</p>
  <p>No Imposto Industrial, o <b>Regime Geral</b> abrange sobretudo as sociedades e os contribuintes com contabilidade organizada; o <b>Regime Simplificado</b> destina-se aos de menor dimensão, com obrigações declarativas mais leves e prazo mais curto — Abril em vez de Maio.</p>
  <p>Se ultrapassares um limiar durante o ano, seja por crescimento das vendas seja por uma importação, tens de comunicar a alteração de regime <b>até ao final do mês seguinte</b> àquele em que a operação ocorreu. Não é automático e não espera pelo fim do exercício.</p>`,
  k:['IVA: exclusão abaixo de 25M; simplificado de 25M a 350M; geral acima de 350M','Regime simplificado de IVA: 7% sobre recebimentos, dedução limitada a 10%','Imposto Industrial tem Regime Geral e Simplificado, com prazos distintos','Ultrapassar o limiar obriga a mudar de regime até ao fim do mês seguinte'],
  q:{p:'Uma empresa facturou 90 milhões de Kz no ano anterior. Em que regime de IVA se enquadra?',o:['Regime de exclusão','Regime simplificado','Regime geral','Fica isenta de IVA'],r:1,
   e:'Está entre os 25 e os 350 milhões, logo no regime simplificado: paga 7% sobre o volume de negócios efectivamente recebido, sem liquidar IVA nas facturas, com dedução limitada a 10% do imposto suportado em compras ao regime geral.'}},

 {t:'A factura: o documento que sustenta tudo',min:'5 min',
  c:`<p>Em fiscalidade, o que não está documentado não existe. A factura é o documento que prova a operação para os dois lados: legitima o teu proveito e legitima o custo e a dedução do teu cliente.</p>
  <p>Uma factura válida identifica o <b>emitente</b> com nome, morada e NIF; identifica o <b>adquirente</b>, incluindo o NIF sempre que este seja sujeito passivo; descreve os bens ou serviços com quantidade e preço; indica a <b>taxa de IVA</b> aplicada e o imposto liquidado, ou o motivo da isenção com referência à norma; tem <b>numeração sequencial</b>; e é emitida por software certificado.</p>
  <p>Três regras que evitam problemas. Primeira: a factura emite-se no momento da transmissão ou da prestação, não quando o cliente paga — o IVA é devido pela operação, não pelo recebimento, salvo no regime de caixa. Segunda: nunca se rasga uma factura emitida; corrige-se por nota de crédito. Terceira: se a operação é isenta, a factura tem de dizer <i>porquê</i>, citando a norma — "isento" sozinho não chega e é uma das correcções mais comuns em inspecção.</p>`,
  k:['Factura válida exige NIF de ambas as partes, descrição, taxa e numeração sequencial','Emissão obrigatória por software certificado pela AGT','Emite-se na operação, não no recebimento','Correcções fazem-se por nota de crédito, nunca destruindo o documento'],
  q:{p:'Prestaste um serviço em Março e o cliente só paga em Junho. Quando emites a factura?',o:['Em Junho, quando recebes','Em Março, quando o serviço é prestado','No fim do exercício','Quando o cliente pedir'],r:1,
   e:'O facto gerador é a prestação do serviço, não o recebimento. A factura emite-se em Março e o IVA é devido nesse período — a única excepção é o regime de caixa, aplicável por opção e sujeito a condições próprias.'}},

 {t:'O mês fiscal de um pequeno negócio',min:'5 min',
  c:`<p>A vida fiscal de uma empresa tem um ritmo mensal bastante previsível. Até ao <b>dia 10</b>, entrega-se o INSS relativo às remunerações do mês anterior. Até ao <b>final do mês</b>, entrega-se o IRT retido aos trabalhadores, as retenções na fonte de 6,5% sobre serviços que tenhas pago, o Imposto de Selo devido, e apura-se e paga-se o IVA do período anterior.</p>
  <p>Há aqui uma armadilha de tesouraria que derruba muitos negócios. O IVA que cobras ao cliente <b>não é teu</b> — é dinheiro do Estado que está temporariamente na tua conta. Se o gastares em stock ou salários, no fim do mês não terás com que pagar, e o problema repete-se e agrava-se com juros. A prática que resolve isto é banal e eficaz: separar o IVA cobrado numa conta à parte, no próprio dia em que recebes.</p>
  <p>O mesmo raciocínio vale para o IRT e o INSS retidos. Não são custo da empresa, são dinheiro de terceiros à guarda dela. Reter e não entregar é a infracção mais grave desta lista e pode ter consequências criminais.</p>`,
  k:['Dia 10: INSS. Fim do mês seguinte: IVA, IRT retido, retenções de 6,5%, Selo','IVA cobrado é dinheiro do Estado à guarda da empresa','Separar o IVA numa conta própria evita a espiral de dívida fiscal','Reter e não entregar é a infracção mais grave'],
  q:{p:'Recebeste 11.400.000 Kz de um cliente, dos quais 1.400.000 são IVA. Quanto é receita tua?',o:['11.400.000','10.000.000','9.000.000','Depende do regime de Imposto Industrial'],r:1,
   e:'A receita é 10.000.000 Kz. Os 1.400.000 de IVA são do Estado e serão entregues no apuramento do período — deduzidos do IVA que tu próprio suportaste nas compras. Tratar o valor total como receita é a origem mais comum de rupturas de tesouraria.'}},

 {t:'Erros que custam caro',min:'5 min',
  c:`<p>Cinco falhas concentram a maioria das coimas em pequenos negócios.</p>
  <p><b>Pagar serviços sem reter os 6,5%.</b> A responsabilidade pela entrega é de quem paga. Se não retiveste, respondes pelo imposto em falta com multa e juros — e recuperar o valor junto do prestador raramente acontece.</p>
  <p><b>Aceitar custos sem documento válido.</b> Uma despesa real mas sem factura em nome da empresa é acrescida ao lucro tributável. Na prática, pagas 25% de Imposto Industrial sobre dinheiro que efectivamente gastaste.</p>
  <p><b>Confundir a conta da empresa com a conta pessoal.</b> Levantamentos do sócio sem enquadramento podem ser requalificados como distribuição de lucros e tributados em IAC.</p>
  <p><b>Deixar passar prazos declarativos por não haver imposto a pagar.</b> A multa aplica-se à falta de declaração, mesmo quando o valor a pagar é zero.</p>
  <p><b>Ignorar notificações.</b> As notificações da AGT têm prazos de resposta curtos. O silêncio consolida a liquidação e fecha a porta à reclamação graciosa — que é gratuita e muitas vezes resolve o assunto sem tribunal.</p>`,
  k:['A responsabilidade da retenção é sempre de quem paga','Custo sem documento válido é acrescido ao lucro tributável','Levantamentos do sócio podem ser requalificados como dividendos','Declarar a zero continua a ser obrigatório','Responder às notificações dentro do prazo preserva os teus meios de defesa'],
  q:{p:'Pagaste 5.000.000 Kz a um consultor residente e não retiveste nada. Qual é a consequência?',o:['Nenhuma, o consultor é que declara','A empresa responde pelos 325.000 Kz em falta, com multa e juros','O valor é apenas acrescido ao lucro tributável','A AGT notifica o consultor'],r:1,
   e:'A retenção de 6,5% — 325.000 Kz — cabia à empresa pagadora. Sendo ela o substituto tributário, responde pelo imposto não retido, acrescido de multa e juros, mesmo que o prestador venha a declarar o rendimento.'}},

 {t:'Preço, margem e imposto',min:'6 min',
  c:`<p>Muita gente fixa preços a partir do custo e da margem desejada, e só depois descobre o que sobra. Em Angola, com IVA a 14% e retenções na fonte a 6,5%, essa ordem produz surpresas caras.</p>
  <p>Comece-se pela distinção fundamental. O <b>IVA não é margem nem custo</b>: acresce ao preço e é do Estado. Se vendes um bem por 10.000 Kz e estás no regime geral, facturas 11.400 e ficas com 10.000. Anunciar 10.000 e depois acrescentar IVA à frente do cliente é o erro comercial; incluir o IVA no preço anunciado e esquecer que 1.228 desses 10.000 não são teus é o erro contabilístico.</p>
  <p>Para converter um preço com IVA incluído no valor sem imposto, divide-se por 1,14. Um preço de balcão de 10.000 Kz corresponde a 8.772 Kz de receita e 1.228 Kz de IVA.</p>
  <p>A <b>retenção na fonte</b> é diferente: não acresce, subtrai. Se prestas um serviço de 5.000.000 Kz a uma empresa com contabilidade organizada, recebes 4.675.000 e os restantes 325.000 vão para o Estado por conta do teu imposto do ano. Não é um custo — é imposto teu adiantado — mas é dinheiro que não entra na conta este mês. Quem constrói orçamentos de tesouraria com o valor facturado em vez do valor recebido, falha sistematicamente.</p>
  <p>Há ainda o efeito do <b>regime</b>. No regime de exclusão não liquidas IVA, mas também não deduzes o IVA que suportas nas compras — ele fica dentro do teu custo. Isso significa que dois concorrentes com o mesmo preço de venda podem ter margens muito diferentes só por estarem em regimes distintos. Ao aproximares-te de um limiar, o preço tem de ser repensado, porque a estrutura de custo muda de um mês para o outro.</p>`,
  k:['IVA acresce ao preço e não é receita; retenção subtrai ao recebimento e é imposto adiantado','Preço com IVA incluído dividido por 1,14 dá a receita efectiva','Orçamentos de tesouraria devem usar o valor recebido, não o facturado','No regime de exclusão o IVA suportado entra no custo, o que altera a margem'],
  q:{p:'Vendes ao balcão por 11.400 Kz com IVA incluído, no regime geral. Qual é a tua receita?',o:['11.400 Kz','10.000 Kz','9.804 Kz','8.772 Kz'],r:1,
   e:'Divide-se por 1,14: 11.400 ÷ 1,14 = 10.000 Kz de receita e 1.400 Kz de IVA, que é do Estado. Tratar os 11.400 como receita infla o resultado e cria uma dívida fiscal invisível.'}}
]},
{
 nome:'Empresário & gestor',sub:'Avançado · 6 módulos',
 mods:[
 {t:'Imposto Industrial: do resultado ao lucro tributável',min:'7 min',
  c:`<p>O ponto de partida do Imposto Industrial não é a receita, é o <b>resultado contabilístico</b> apurado nas demonstrações financeiras. Sobre esse resultado fazem-se correcções fiscais — acréscimos e deduções — para chegar ao <b>lucro tributável</b>, que é a base da liquidação.</p>
  <p>Os <b>acréscimos</b> mais frequentes são despesas sem documento válido, multas e coimas, o próprio Imposto Industrial contabilizado como custo, provisões não previstas na lei, amortizações acima das taxas máximas legais, donativos fora do regime do mecenato e encargos sem relação com a actividade. Cada um destes valores é somado de volta ao resultado.</p>
  <p>Sobre o lucro tributável aplica-se a taxa: <b>25%</b> na generalidade, <b>10%</b> nas actividades agrícolas, aquícolas, apícolas, avícolas, piscatórias, silvícolas e pecuárias, e <b>35%</b> na banca, seguros, telecomunicações e petrolíferas angolanas.</p>
  <p>O imposto não se paga todo no fim. Há uma <b>autoliquidação provisória de 2%</b> sobre o volume total das vendas do primeiro semestre, entregue até ao último dia útil de Agosto, e há as <b>retenções de 6,5%</b> que os teus clientes te fizeram ao longo do ano. Ambos são deduzidos ao imposto final — e é por isso que uma empresa com muitos serviços a clientes com contabilidade organizada pode chegar a Maio com imposto já pago a mais e apurar um crédito.</p>`,
  k:['Lucro tributável = resultado contabilístico + acréscimos − deduções fiscais','Taxas: 25% geral, 10% sector primário, 35% banca, seguros, telecom e petróleo','Pagamento provisório de 2% sobre vendas do 1.º semestre, até ao último dia útil de Agosto','Retenções de 6,5% sofridas são dedutíveis ao imposto final'],
  q:{p:'Resultado contabilístico de 30M, com 4M de despesas sem documento e 1M de multas. Qual é o lucro tributável?',o:['30 milhões','35 milhões','26 milhões','25 milhões'],r:1,
   e:'Os 4M de despesas não documentadas e 1M de multas são custos não aceites fiscalmente e voltam a ser somados: 30 + 4 + 1 = 35 milhões. À taxa geral de 25%, o imposto seria de 8,75 milhões, e não de 7,5 milhões.'}},

 {t:'IVA a fundo: dedução, cativação e reembolso',min:'7 min',
  c:`<p>O IVA funciona por <b>crédito de imposto</b>: liquidas nas vendas, deduzes o que suportaste nas compras, entregas a diferença. O direito à dedução exige três condições cumulativas — que o imposto conste de factura válida em teu nome, que os bens ou serviços se destinem à actividade tributada, e que a dedução seja exercida dentro do prazo legal.</p>
  <p>Só conferem direito a dedução os documentos emitidos em nome e com o NIF do sujeito passivo: facturas de sujeitos passivos do regime geral emitidas nos termos do Regime Jurídico das Facturas, o recibo de pagamento do imposto suportado na importação, e os recibos emitidos a sujeitos passivos enquadrados no regime de caixa. Um documento fora desta lista não sustenta dedução, por mais real que seja a despesa.</p>
  <p>Nem tudo é dedutível. Ficam de fora, em regra, viaturas de turismo, combustíveis fora das condições legais, despesas de representação, alojamento e restauração, e as aquisições afectas a operações isentas sem direito a dedução. Empresas com actividades mistas — parte tributada, parte isenta — têm de aplicar um <b>pro rata</b> ou afectação real.</p>
  <p>A <b>cativação</b> é uma particularidade angolana com forte impacto de tesouraria. Quando facturas ao Estado ou aos seus serviços e organismos, eles retêm <b>100%</b> do IVA e entregam-no directamente. Quando facturas ao BNA, a bancos comerciais, seguradoras, resseguradoras ou operadoras de telecomunicações, eles cativam <b>50%</b>. Recebes a factura líquida dessa parte, mas continuas a poder deduzir o IVA das tuas compras — o que gera com frequência posições credoras permanentes em fornecedores do Estado e da banca.</p>
  <p>O <b>reembolso</b> é possível nas condições do Código, mas é um processo de análise. Na gestão corrente, o crédito reporta-se para os períodos seguintes até absorção.</p>`,
  k:['Dedução exige factura válida, afectação à actividade tributada e prazo','Há exclusões do direito à dedução e regras de pro rata em actividade mista','Cativação: 100% pelo Estado, 50% pela banca, seguros e telecomunicações','Fornecedores do Estado tendem a acumular crédito estrutural de IVA'],
  q:{p:'Facturas 100M + 14M de IVA a um banco comercial. Quanto IVA recebes tu?',o:['14 milhões','7 milhões — o banco cativa metade','Zero — o banco cativa tudo','Depende do teu regime'],r:1,
   e:'Os bancos comerciais cativam 50% do IVA das facturas dos seus fornecedores. Recebes 7 milhões e o banco entrega os outros 7 directamente ao Estado. No teu apuramento, esse imposto cativo é considerado — mas o efeito de tesouraria é imediato e deve ser previsto.'}},

 {t:'Retenções na fonte: onde a empresa é cobradora',min:'6 min',
  c:`<p>A empresa é substituto tributário em várias frentes ao mesmo tempo, e cada uma tem a sua taxa.</p>
  <p><b>IRT do Grupo A</b>: retém sobre os salários, segundo a tabela progressiva, e entrega até ao final do mês seguinte. <b>IRT do Grupo B</b>: retém 6,5% sobre honorários de profissionais liberais, administradores e gerentes. <b>Imposto Industrial sobre serviços</b>: retém 6,5% a prestadores residentes e <b>15%</b> a prestadores não residentes sem estabelecimento estável em Angola. <b>IAC</b>: retém 10% ou 15%, consoante a secção, sobre dividendos, juros e royalties que pague. <b>Imposto Predial</b>: retém sobre a renda paga ao senhorio, se tiver contabilidade organizada.</p>
  <p>A retenção a não residentes merece atenção especial. Serviços contratados a fornecedores estrangeiros — consultoria, licenças de software, assistência técnica — são frequentemente facturados sem qualquer menção fiscal, e a empresa angolana paga o valor cheio. A obrigação de reter 15% mantém-se na mesma. Contratualmente, isto resolve-se antes: ou o preço é acordado já líquido de retenção, ou fica claro que a retenção será feita. Descobrir isto depois transforma um contrato de 100.000 dólares num custo de 117.647.</p>`,
  k:['Salários pela tabela; Grupo B e serviços residentes a 6,5%','Serviços de não residentes sem estabelecimento estável: 15%','IAC retido a 10% ou 15% conforme a secção','A retenção a estrangeiros deve ser negociada no contrato, não descoberta no pagamento'],
  q:{p:'Contratas consultoria a uma empresa portuguesa sem estabelecimento estável em Angola, por 100.000 USD. Que retenção aplicas?',o:['Nenhuma, é fornecedor estrangeiro','15% de Imposto Industrial','6,5% de Imposto Industrial','Apenas IVA por autoliquidação'],r:1,
   e:'Serviços prestados por entidades não residentes sem estabelecimento estável são tributados por retenção na fonte a 15%. Há ainda que considerar a autoliquidação de IVA sobre a importação de serviços — e verificar se existe convenção para evitar a dupla tributação aplicável.'}},

 {t:'Governar o calendário e a prova',min:'6 min',
  c:`<p>Numa empresa organizada, a fiscalidade não é um acontecimento anual — é um processo mensal com dois anexos anuais. O ciclo mensal fecha com o INSS até ao dia 10 e, até ao final do mês, o IVA, o IRT, as retenções e o Imposto de Selo. O ciclo anual tem dois picos: <b>Abril</b> para a Declaração Modelo 2 do Regime Simplificado, <b>Maio</b> para a Declaração Modelo 1 do Regime Geral, mais <b>Agosto</b> para o pagamento provisório de 2% e <b>Dezembro</b> para o Imposto Predial sobre a detenção.</p>
  <p>O que separa uma empresa que passa bem numa inspecção de uma que sofre não é a ausência de erros — é o <b>dossier fiscal</b>. Ter organizados, por exercício: mapas de amortizações, inventários valorizados, extractos de contas correntes com fornecedores e clientes, contratos, comprovativos de retenção e de pagamento, e a reconciliação entre as declarações periódicas de IVA e a contabilidade. Uma divergência entre o IVA declarado e o volume de negócios contabilizado é o primeiro sinal que qualquer inspecção procura.</p>
  <p>A regra de ouro é simples: cada valor declarado deve ser reconstruível a partir da contabilidade em menos de cinco minutos. Se não for, o problema já existe — só ainda não foi detectado.</p>`,
  k:['Ciclo mensal: INSS até 10; IVA, IRT, retenções e Selo até ao fim do mês seguinte','Ciclo anual: Abril, Maio, Agosto e Dezembro','Dossier fiscal por exercício é a melhor defesa em inspecção','Reconciliar IVA declarado com volume de negócios contabilizado, todos os meses'],
  q:{p:'Qual é o primeiro cruzamento que uma inspecção tende a fazer?',o:['Comparar salários com o sector','Confrontar o IVA declarado com o volume de negócios contabilizado','Verificar o capital social','Auditar o inventário físico'],r:1,
   e:'É o cruzamento mais rápido e mais revelador: se as declarações periódicas de IVA não batem certo com o volume de negócios da contabilidade, há omissão de proveitos ou erro de enquadramento. Reconciliar isto mensalmente evita a maior parte das correcções.'}},

 {t:'Tesouraria fiscal: gerir o ano',min:'6 min',
  c:`<p>A maior parte das crises fiscais em empresas saudáveis não é um problema de rentabilidade — é um problema de calendário. O imposto vence em datas fixas; a receita entra em datas variáveis. É esse desencontro que se gere.</p>
  <p><b>Separar o que não é seu.</b> Três valores passam pela conta da empresa sem lhe pertencerem: o IVA cobrado aos clientes, o IRT retido aos trabalhadores e as retenções feitas a prestadores. Provisionar estes três valores no dia em que entram — numa conta distinta ou, no mínimo, numa rubrica de tesouraria separada — resolve sozinho a maioria dos incumprimentos.</p>
  <p><b>Mapear os picos.</b> O ano tem quatro pontos de esforço: Abril ou Maio, com a declaração anual e o saldo do Imposto Industrial; Agosto, com o pagamento provisório de 2% sobre as vendas do primeiro semestre; Dezembro, com o Imposto Predial da detenção; e todos os meses, com o ciclo corrente. Um plano de tesouraria que não marque Agosto e Maio a vermelho está incompleto.</p>
  <p><b>Antecipar o efeito da cativação.</b> Quem factura ao Estado recebe as facturas com o IVA cativado a 100% e à banca com 50%. Continua a deduzir integralmente o IVA das compras, o que gera crédito estrutural. Esse crédito é um activo, mas é um activo sem liquidez: reporta-se para períodos seguintes ou depende de um pedido de reembolso, que é um processo de análise. Empresas com carteira concentrada no Estado devem modelar isso explicitamente.</p>
  <p><b>Gerir o crédito de imposto e as retenções sofridas.</b> Uma empresa de serviços com muitos clientes de contabilidade organizada chega ao fim do ano com retenções acumuladas que, somadas ao pagamento provisório, podem exceder o imposto devido. Isso não é uma boa notícia — é dinheiro parado no Estado. Antecipar esse cenário permite ajustar o pagamento provisório e evitar imobilizar tesouraria durante um ano.</p>
  <p>A conclusão prática é simples: o calendário fiscal não é uma obrigação administrativa, é uma restrição de tesouraria com datas conhecidas com um ano de antecedência. Poucas restrições são tão previsíveis, e poucas são tão frequentemente ignoradas.</p>`,
  k:['IVA cobrado, IRT retido e retenções feitas são dinheiro de terceiros e devem ser segregados no dia em que entram','Marcar Maio, Agosto e Dezembro como picos no plano de tesouraria','A cativação gera crédito de IVA sem liquidez em quem factura ao Estado','Retenções sofridas em excesso são tesouraria imobilizada, não uma poupança'],
  q:{p:'Uma empresa de serviços prevê imposto de 20M e já sofreu 18M de retenções mais 6M de pagamento provisório. O que isto significa?',o:['Vai pagar 44M no total','Tem 4M de crédito, ou seja, tesouraria imobilizada no Estado','Não precisa de declarar','Deve reduzir a facturação'],r:1,
   e:'Retenções e pagamento provisório somam 24M contra 20M devidos: há 4M de crédito. É um activo, mas sem liquidez imediata — reporta-se ou depende de pedido de reembolso. Prever isto permite ajustar o pagamento provisório e não imobilizar caixa durante um ano.'}},


 {t:'Planeamento legítimo, benefícios e riscos',min:'6 min',
  c:`<p>Há uma diferença jurídica clara, e nem sempre óbvia na prática, entre três coisas. <b>Gestão fiscal</b> é escolher, entre alternativas legalmente equivalentes, a menos onerosa — decidir a forma jurídica, o momento de um investimento, a estrutura de financiamento. É legítimo e é dever de qualquer gestor. <b>Elisão abusiva</b> é construir operações artificiais, sem substância económica, cujo único propósito é obter vantagem fiscal — e a administração pode desconsiderá-las. <b>Evasão</b> é ocultar factos ou falsear documentos, e é infracção, podendo ser crime.</p>
  <p>Do lado dos incentivos, a lei angolana prevê <b>benefícios ao investimento privado</b>, com reduções de taxa e isenções por zona de desenvolvimento e sector prioritário, dependentes de registo e aprovação prévia. O OGE 2026 mantém a dedutibilidade dos custos incorridos pelos sectores agrícola e pecuário em infra-estruturas de produção e escoamento, por um período de cinco anos, mediante aprovação prévia da AGT. Há ainda isenções de direitos aduaneiros, Imposto Predial, IVA e Imposto de Selo para projectos criados pelo Titular do Poder Executivo com parecer prévio do Ministério das Finanças.</p>
  <p>Os riscos que crescem à medida que a empresa cresce são três: <b>preços de transferência</b> em operações com entidades relacionadas, que devem obedecer ao princípio de plena concorrência e ser documentadas; <b>subcapitalização</b>, quando o financiamento por dívida de accionistas substitui capital próprio; e a <b>requalificação de pagamentos</b> a sócios como distribuição de lucros, com IAC associado.</p>
  <p>O critério prático que resolve a maior parte das dúvidas: se a operação só faz sentido por causa do imposto, provavelmente não faz sentido.</p>`,
  k:['Gestão fiscal é legítima; elisão abusiva é desconsiderada; evasão é infracção','Benefícios ao investimento dependem de registo e aprovação prévia','Sector agrícola e pecuário: dedutibilidade de infra-estruturas por 5 anos, com aprovação da AGT','Preços de transferência exigem plena concorrência e documentação'],
  q:{p:'Uma operação entre empresas do mesmo grupo é facturada muito abaixo do preço de mercado. Qual é o risco?',o:['Nenhum, são a mesma família empresarial','Correcção por preços de transferência, com ajustamento do lucro tributável','Apenas um problema contabilístico','Perda do direito à dedução do IVA'],r:1,
   e:'Operações com entidades relacionadas devem respeitar o princípio de plena concorrência — o preço que seria praticado entre partes independentes. A administração pode corrigir a matéria colectável para o valor de mercado e o ónus da documentação é da empresa.'}}
]},
{
 nome:'Técnico & contabilista sénior',sub:'Especialização · 7 módulos',
 mods:[
 {t:'Inspecção tributária: antes, durante e depois',min:'8 min',
  c:`<p>Uma inspecção começa com uma <b>ordem de serviço</b> notificada ao contribuinte, que identifica o âmbito — os tributos e os exercícios abrangidos — e o seu carácter, geral ou parcial. Este documento é o primeiro que se lê com atenção: a inspecção não pode extravasar o âmbito notificado sem nova ordem, e essa delimitação sustenta qualquer contestação posterior.</p>
  <p>Durante o procedimento, o contribuinte tem <b>deveres de colaboração</b> — facultar contabilidade, documentos e informações — mas conserva garantias. A recusa injustificada de colaboração legitima o recurso a <b>métodos indirectos</b> de determinação da matéria colectável, que é o pior cenário possível: a base tributável passa a ser estimada por indicadores e o ónus de demonstrar o excesso transfere-se para o contribuinte.</p>
  <p>Concluída a instrução, a administração notifica o <b>projecto de decisão ou relatório de inspecção</b> e abre o <b>direito de audição prévia, com prazo de 30 dias</b>. Esta é a fase mais subvalorizada de todo o processo e também a mais barata: é aqui que se juntam documentos, se corrigem factos e se desfazem equívocos antes de existir liquidação. Muitas correcções caem por simples junção de comprovativos que não constavam do dossier.</p>
  <p>Depois do relatório final vem a <b>liquidação adicional</b>, com juros compensatórios e multa. A partir da notificação corre o prazo de <b>30 dias para reclamação administrativa</b>.</p>
  <p>A preparação faz-se muito antes. Um dossier fiscal por exercício com mapas de amortizações, inventários valorizados, extractos de contas correntes, contratos, comprovativos de retenção e a reconciliação entre declarações de IVA e contabilidade transforma uma inspecção de semanas numa de dias.</p>`,
  k:['A ordem de serviço delimita tributos e exercícios — a inspecção não pode ultrapassá-la','Falta de colaboração abre a porta aos métodos indirectos e inverte o ónus da prova','Audição prévia: 30 dias, com o projecto de relatório em mãos','Reclamação administrativa: 30 dias a contar da notificação da liquidação'],
  q:{p:'Recebes o projecto de relatório de inspecção com correcções que consideras erradas. Qual é o primeiro passo?',o:['Aguardar a liquidação e reclamar depois','Exercer o direito de audição prévia nos 30 dias, juntando prova','Impugnar judicialmente de imediato','Pedir revisão da matéria colectável'],r:1,
   e:'A audição prévia ocorre antes de existir liquidação, não tem custo e permite juntar documentos e argumentos que podem eliminar a correcção. Esperar pela liquidação significa passar a discutir uma dívida já constituída, com juros e multa a correr.'}},

 {t:'Contencioso: da reclamação ao tribunal',min:'8 min',
  c:`<p>O sistema angolano tem uma via administrativa e uma via judicial, e a segunda não depende da primeira.</p>
  <p>A <b>reclamação administrativa</b> apresenta-se no prazo de 30 dias contados da notificação. Se a administração não responder, considera-se omitido o dever de resposta ao fim de <b>45 dias</b> — o que abre a porta aos meios seguintes sem ficar refém do silêncio. Quando a reclamação é atendida e dela resulta exoneração de importância superior a 10.000.000 Kz, a decisão do Chefe de Repartição Fiscal tem de ser confirmada pelo escalão superior, sob pena de nulidade.</p>
  <p>O <b>recurso hierárquico</b> é dirigido ao órgão máximo da administração tributária e discute a decisão final do procedimento. Nestes procedimentos, o direito de audição só existe se não tiver sido exercido em fase anterior por facto imputável à administração.</p>
  <p>A <b>impugnação judicial</b> corre no Tribunal Fiscal e Aduaneiro e não depende de prévia reclamação ou recurso hierárquico. É a via para discutir a legalidade do acto tributário. Já a <b>oposição</b> corre dentro do processo de execução fiscal e discute a exigibilidade da dívida, não a sua legalidade — confundir as duas é um erro processual comum e caro.</p>
  <p>Na <b>execução fiscal</b>, o executado que informe da pendência de reclamação ou impugnação é notificado para prestar <b>garantia idónea em 15 dias</b>. Prestada a garantia — ou feita penhora de bens de valor suficiente — a execução suspende-se. Sem garantia, procede-se de imediato à penhora.</p>
  <p>Quando se apura erro imputável aos serviços de que tenha resultado pagamento superior ao devido, são devidos <b>juros indemnizatórios</b> a favor do contribuinte. Devem ser requeridos na própria reclamação, recurso ou impugnação — pedir depois é possível, mas com prazos curtos.</p>`,
  k:['Reclamação: 30 dias; omissão de resposta relevante ao fim de 45 dias','Impugnação judicial não depende de reclamação prévia','Impugnação discute legalidade; oposição em execução discute exigibilidade','Garantia idónea em 15 dias suspende a execução; sem ela, penhora imediata','Juros indemnizatórios devem ser requeridos no próprio meio de defesa'],
  q:{p:'Qual é a diferença essencial entre impugnação judicial e oposição à execução?',o:['Nenhuma, são o mesmo meio','A impugnação discute a legalidade do acto; a oposição discute a exigibilidade da dívida','A impugnação é administrativa e a oposição é judicial','A oposição aplica-se apenas ao IVA'],r:1,
   e:'A impugnação ataca o acto tributário em si — incidência, taxa, apuramento. A oposição, dentro da execução fiscal, invoca fundamentos como pagamento já efectuado, prescrição ou ilegitimidade do executado. Usar o meio errado leva à rejeição sem apreciação do mérito.'}},

 {t:'Não residentes e convenções de dupla tributação',min:'7 min',
  c:`<p>Sempre que uma empresa angolana paga a uma entidade estrangeira, há três perguntas a fazer, por esta ordem.</p>
  <p><b>Existe estabelecimento estável em Angola?</b> Se sim, a entidade é tributada como qualquer contribuinte angolano, com obrigações declarativas próprias. Se não, aplica-se a tributação por retenção na fonte.</p>
  <p><b>Que natureza tem o rendimento?</b> Serviços prestados por não residente sem estabelecimento estável: retenção de <b>15%</b>. Dividendos e royalties: <b>10%</b> de IAC. Juros: <b>15%</b>. A qualificação determina a taxa, e contratos mistos — licença de software com assistência técnica associada, por exemplo — devem separar as componentes, sob pena de a administração qualificar o conjunto pela taxa mais elevada.</p>
  <p><b>Há convenção aplicável?</b> Angola tem uma rede de convenções para evitar a dupla tributação ainda em construção, com destaque para as celebradas com Portugal e com os Emirados Árabes Unidos, havendo outras em diferentes fases — vale sempre confirmar o estado actual antes de aplicar. Quando existe convenção, as taxas de retenção podem ser reduzidas, mas o benefício não é automático: depende de <b>certificado de residência fiscal</b> emitido pela autoridade do outro Estado e, em regra, de formulário próprio, obtido <i>antes</i> do pagamento. Sem essa prova no momento do pagamento, retém-se à taxa interna.</p>
  <p>Há ainda o <b>IVA na importação de serviços</b>: o adquirente angolano autoliquida o imposto, liquidando e deduzindo em simultâneo quando tem direito integral à dedução. Não sendo o direito integral, gera custo efectivo.</p>
  <p>Por fim, a moeda. As operações em divisas convertem-se ao câmbio aplicável na data relevante, e as diferenças cambiais têm tratamento próprio no apuramento do lucro tributável — em economias com desvalorização acentuada, esta linha chega a ser maior do que o resultado operacional.</p>`,
  k:['Primeiro apurar se há estabelecimento estável — muda todo o enquadramento','Serviços de não residente 15%; dividendos e royalties 10%; juros 15%','Contratos mistos devem separar componentes de natureza fiscal distinta','A convenção só se aplica com certificado de residência obtido antes do pagamento','Importação de serviços implica autoliquidação de IVA pelo adquirente'],
  q:{p:'Um fornecedor estrangeiro apresenta certificado de residência três meses depois do pagamento. Que taxa devias ter aplicado?',o:['A taxa reduzida da convenção, com efeito retroactivo automático','A taxa interna, por não haver prova no momento do pagamento','Nenhuma, o certificado dispensa a retenção','Metade da taxa interna'],r:1,
   e:'A aplicação da taxa convencional depende de prova da residência no momento em que o imposto é devido. Sem ela, retém-se à taxa interna. A recuperação posterior é possível por pedido de restituição, mas é processo autónomo, moroso, e o ónus recai sobre o beneficiário.'}},

 {t:'Preços de transferência e operações intragrupo',min:'7 min',
  c:`<p>Quando duas entidades relacionadas transaccionam entre si, o preço deixa de resultar de negociação de mercado e passa a ser uma decisão do grupo. Por isso a lei exige que essas operações respeitem o <b>princípio de plena concorrência</b>: o preço praticado deve ser o que partes independentes acordariam em condições comparáveis.</p>
  <p>As operações mais escrutinadas são cinco: <b>venda de bens</b> entre empresas do grupo; <b>prestação de serviços intragrupo</b> e management fees; <b>royalties</b> por uso de marca ou tecnologia; <b>financiamentos</b> entre sócios e sociedade; e <b>partilha de custos</b> centrais.</p>
  <p>Nos serviços intragrupo há duas perguntas antes do preço: o serviço foi <i>efectivamente prestado</i> e traz <i>benefício económico</i> à entidade angolana? Um management fee sem evidência de serviço concreto é desconsiderado por inteiro, independentemente do preço praticado. A documentação necessária é banal mas tem de existir: contrato, descrição do serviço, chave de repartição, evidência de execução.</p>
  <p>Nos financiamentos coexistem dois riscos. A <b>taxa de juro</b> deve ser de mercado — juros de suprimentos acima da referência são acrescidos ao lucro tributável. E a <b>subcapitalização</b>: quando o financiamento por dívida de accionistas substitui capital próprio de forma desproporcionada, os juros podem ser requalificados como distribuição de lucros, com IAC associado.</p>
  <p>O mesmo raciocínio de requalificação aplica-se a <b>levantamentos e adiantamentos a sócios</b> sem enquadramento contratual: são candidatos naturais a tratamento como distribuição de lucros.</p>
  <p>A norma geral antiabuso fecha o quadro: actos ou negócios praticados com abuso de formas jurídicas com a finalidade de obter vantagem fiscal são desconsiderados para efeitos tributários, tributando-se de acordo com a substância económica — com agravamento por via de juros compensatórios.</p>`,
  k:['Plena concorrência: o preço deve ser o de partes independentes em condições comparáveis','Serviços intragrupo exigem prova de prestação efectiva e de benefício económico','Juros acima de mercado são acrescidos; subcapitalização pode gerar requalificação em dividendos','Adiantamentos a sócios sem enquadramento tendem a ser tratados como distribuição de lucros','A norma antiabuso permite tributar segundo a substância e não a forma'],
  q:{p:'A casa-mãe factura 2% do volume de negócios como management fee, sem descrição de serviços. Qual é o risco principal?',o:['Ajustar o preço para 1%','Desconsideração integral do custo, por falta de prova de serviço efectivo','Apenas correcção do IVA','Nenhum, é prática corrente'],r:1,
   e:'Antes de discutir se o preço é de mercado, discute-se se houve serviço. Sem contrato, descrição, chave de repartição e evidência de execução, o custo é desconsiderado na totalidade — e não apenas ajustado —, com o correspondente acréscimo ao lucro tributável.'}},

 {t:'Contabilização e reconciliações fiscais',min:'8 min',
  c:`<p>A ligação entre a contabilidade e as declarações é o terreno próprio do contabilista sénior. Três reconciliações devem estar feitas todos os meses, e a sua ausência é o que transforma erros pequenos em correcções grandes.</p>
  <p><b>Reconciliação de IVA.</b> O IVA liquidado nas declarações do período tem de bater com o volume de negócios contabilizado, ajustado das operações isentas, das exportações e das notas de crédito. Divergências persistentes indiciam omissão de proveitos ou erro de enquadramento — e é o primeiro cruzamento que qualquer inspecção faz.</p>
  <p><b>Reconciliação de retenções.</b> O total retido e declarado deve corresponder aos movimentos das contas de terceiros: salários processados, honorários pagos, rendas e serviços contratados. Uma retenção contabilizada e não entregue é uma dívida silenciosa que cresce com juros e envolve responsabilidade pessoal dos gerentes.</p>
  <p><b>Reconciliação das contas com o Estado.</b> Os saldos das subcontas de imposto devem ser explicáveis linha a linha e conciliados com os extractos do Portal do Contribuinte. Saldos antigos sem explicação são quase sempre erros de imputação — ou pagamentos feitos e nunca relevados.</p>
  <p>No encerramento, o imposto do exercício exige <b>estimativa</b> contabilizada como custo e o reconhecimento das diferenças entre o tratamento contabilístico e o fiscal. As diferenças <b>permanentes</b> — multas, despesas não documentadas — nunca revertem. As <b>temporárias</b> — provisões não aceites, amortizações acima dos limites — revertem em exercícios futuros e são a origem dos activos e passivos por impostos diferidos, quando a estrutura de relato os reconhece.</p>
  <p>Uma prática que vale por si: manter, por exercício, um mapa único que parta do resultado contabilístico e chegue ao imposto liquidado, com cada correcção referenciada ao documento que a suporta. É esse mapa que se entrega numa inspecção — e que evita reconstruir de memória três anos depois.</p>`,
  k:['Reconciliar mensalmente IVA declarado com volume de negócios contabilizado','O retido e declarado tem de bater com as contas de terceiros','Conciliar saldos das contas do Estado com os extractos do Portal do Contribuinte','Distinguir diferenças permanentes de temporárias no apuramento','Manter um mapa de correcções fiscais referenciado a documentos, por exercício'],
  q:{p:'Uma provisão não aceite fiscalmente e uma multa de trânsito produzem o mesmo tipo de diferença?',o:['Sim, ambas são permanentes','Não: a provisão é diferença temporária, a multa é permanente','Sim, ambas são temporárias','Não: a multa é temporária e a provisão é permanente'],r:1,
   e:'A provisão não aceite é acrescida agora mas reverte quando o gasto se concretiza e passa a ser aceite — é temporária e gera imposto diferido. A multa nunca é aceite, em exercício nenhum — é permanente e não gera diferido.'}},

 {t:'Regimes especiais e benefícios ao investimento',min:'7 min',
  c:`<p>Uma parte relevante da fiscalidade angolana vive fora dos códigos gerais.</p>
  <p><b>Sector petrolífero.</b> É regulado por lei própria e pelos contratos de concessão ou de partilha de produção. O quadro clássico combina o imposto sobre a produção do petróleo, o imposto sobre o rendimento do petróleo — com taxas substancialmente superiores à taxa geral do Imposto Industrial e que variam consoante o tipo de contrato —, o imposto de transacção do petróleo e a taxa de superfície por quilómetro quadrado de área concessionada. As regras de dedutibilidade, amortização e recuperação de custos são próprias e contratualmente definidas.</p>
  <p><b>Sector mineiro.</b> Rege-se pelo Código Mineiro. Além do Imposto Industrial, incide um imposto sobre o valor dos recursos minerais extraídos, com taxa que varia consoante a categoria do mineral — mais elevada para pedras e metais preciosos, mais baixa para minerais de construção. Existem ainda contribuições para o desenvolvimento local associadas ao título mineiro.</p>
  <p><b>Investimento privado.</b> A lei prevê benefícios por zona de desenvolvimento e por sector prioritário, sob a forma de reduções de taxa e isenções temporárias em Imposto Industrial, Imposto Predial, Imposto de Selo e direitos aduaneiros. O ponto crítico é procedimental: os benefícios dependem de <b>registo e aprovação prévia</b> e caducam se os pressupostos deixarem de se verificar. Um benefício usufruído sem o acto que o titula é uma correcção certa.</p>
  <p><b>Incentivos correntes.</b> O OGE 2026 mantém a dedutibilidade dos custos incorridos pelos sectores agrícola e pecuário em infra-estruturas necessárias à produção e ao escoamento, por um período de cinco anos, mediante aprovação prévia da AGT. Prevê ainda isenções de direitos aduaneiros, Imposto Predial, IVA e Imposto de Selo para projectos criados pelo Titular do Poder Executivo com parecer prévio do Ministério das Finanças, aplicando-se nesses casos o estatuto de agente cativador para efeitos de IVA. Foram também criados benefícios para Operadores Económicos Autorizados.</p>
  <p>Regra prática: nos regimes especiais, a lei geral é supletiva. Antes de aplicar qualquer código, verifica-se o contrato, o título e o acto de aprovação.</p>`,
  k:['Petróleo e mineração têm leis próprias e, no petróleo, condições contratuais','Benefícios ao investimento dependem de registo e aprovação prévia e podem caducar','Sector agrícola e pecuário: dedutibilidade de infra-estruturas por cinco anos, com aprovação da AGT','Nos regimes especiais, o contrato e o título precedem a lei geral'],
  q:{p:'Uma empresa aplica uma isenção prevista para a sua zona de desenvolvimento, mas não tem o acto de aprovação. Qual é o desfecho provável?',o:['A isenção mantém-se, por estar prevista na lei','Liquidação do imposto não pago, com juros e multa','Apenas uma advertência','A isenção converte-se em benefício automático'],r:1,
   e:'Os benefícios ao investimento não operam automaticamente: dependem de registo e de aprovação prévia. Sem o acto que os titula, a administração liquida o imposto que deixou de ser pago, acrescido de juros compensatórios e multa.'}},

 {t:'Fiscalidade cambial e pagamentos ao exterior',min:'7 min',
  c:`<p>Em Angola, pagar a um fornecedor estrangeiro é uma operação com três camadas fiscais e uma camada cambial, e nenhuma delas se resolve no momento do pagamento.</p>
  <p>A <b>primeira camada</b> é a retenção na fonte, que depende da qualificação do rendimento e da existência de estabelecimento estável. A <b>segunda</b> é o IVA na importação de serviços, autoliquidado pelo adquirente, neutro quando há direito integral à dedução e um custo real quando não há. A <b>terceira</b> é a <b>Contribuição Especial sobre Operações Cambiais</b>, que incide sobre a transferência em si, à taxa de 10% para pessoas colectivas e 2,5% para pessoas singulares, calculada sobre o montante em moeda nacional objecto da transferência.</p>
  <p>A ordem importa. A retenção reduz o valor transferido; a CEOC incide sobre o que efectivamente se transfere. Um contrato de 60.000.000 Kz com retenção de 15% transfere 51.000.000, e é sobre esse valor que incidem os 10% de contribuição.</p>
  <p>Estão <b>excluídas</b> do âmbito da CEOC as transferências para despesas de saúde e educação pagas directamente às instituições, bem como as transferências de dividendos e a devolução de capitais mutuados, incluindo os respectivos juros. Estão <b>isentos</b> o Estado e os seus órgãos, estabelecimentos e organismos, com excepção das empresas públicas, as sociedades diamantíferas e as sociedades investidoras petrolíferas.</p>
  <p>A questão mais delicada é a de <b>qualificação</b>. Um pagamento por subscrição de software, por exemplo, pode não remunerar um serviço: numa licença típica, o titular conserva a propriedade intelectual e o utilizador adquire apenas um direito limitado e não exclusivo de uso, o que aproxima o pagamento da lógica dos royalties. A qualificação determina a taxa de retenção, o tratamento em IVA e a análise de sujeição à contribuição — e faz-se lendo o contrato, não a factura.</p>
  <p>Por fim, a camada cambial propriamente dita. A operação depende de autorização e execução por instituição financeira, e a contribuição condiciona a transferência: sem ela provisionada, o pagamento não sai. Uma empresa que planeia a data de pagamento sem planear a contribuição descobre o problema no dia em que o fornecedor deixa de entregar.</p>`,
  k:['Três camadas fiscais: retenção na fonte, IVA autoliquidado e CEOC','A CEOC incide sobre o montante efectivamente transferido, já líquido de retenção','Taxas da CEOC: 10% para pessoas colectivas, 2,5% para singulares','Exclusões: saúde e educação pagas às instituições, dividendos e devolução de capitais mutuados com juros','A qualificação do pagamento resolve-se no contrato, antes da factura'],
  q:{p:'Contrato de 60.000.000 Kz com retenção de 15%. Qual é a base de cálculo da CEOC?',o:['60.000.000','51.000.000','9.000.000','69.000.000'],r:1,
   e:'A retenção reduz o valor a transferir: 60.000.000 − 9.000.000 = 51.000.000. É sobre esse montante, o efectivamente transferido, que incide a contribuição — 5.100.000 Kz à taxa de 10% aplicável a pessoas colectivas.'}}
]},
{
 nome:'Fiscalidade por sector',sub:'Aplicado · 7 módulos',
 mods:[
 {t:'Comércio e distribuição',min:'7 min',
  c:`<p>O comércio é o sector onde o IVA manda em tudo. Quem compra para revender vive de margem, e a margem depende directamente do enquadramento: no regime geral o IVA suportado nas compras é dedutível e não toca no custo; no regime de exclusão fica lá dentro. Dois retalhistas com o mesmo preço de venda podem ter margens muito diferentes só por isso.</p>
  <p><b>Onde o dinheiro se perde.</b> Primeiro, na factura de compra: sem NIF da empresa e sem os requisitos legais, não há dedução de IVA nem custo aceite em Imposto Industrial. O mesmo lote de mercadoria pode custar 14% mais caro por causa de um documento mal emitido. Segundo, no <b>inventário</b>: quebras, furtos, produtos fora de prazo e ofertas comerciais têm de ser documentados. Uma divergência entre o inventário físico e o contabilístico é lida, em inspecção, como omissão de proveitos — e o ónus de explicar é de quem vende.</p>
  <p><b>Mercadoria importada.</b> No comércio de importação, o custo de aquisição não é o preço do fornecedor: é o valor aduaneiro acrescido dos direitos, dos emolumentos e do IEC quando aplicável. O IVA é dedutível para quem está no regime geral, mas direitos e IEC são custo definitivo e têm de entrar na formação do preço antes de se falar de margem.</p>
  <p><b>Descontos e devoluções.</b> Descontos concedidos depois da factura, devoluções de mercadoria e anulações fazem-se por <b>nota de crédito</b>, que regulariza o IVA liquidado. Rasgar ou substituir a factura original é a via errada e deixa rasto no software certificado.</p>
  <p><b>O limiar que muda o negócio.</b> Um comerciante que cresce de 20 para 30 milhões de kwanzas de volume de negócios muda de regime de IVA, e com isso muda a estrutura de custo, o preço e a obrigação declarativa. A alteração de regime tem de ser comunicada até ao final do mês seguinte àquele em que o limiar é ultrapassado.</p>`,
  k:['O regime de IVA determina se o imposto das compras é custo ou é dedutível — e portanto a margem','Factura de compra sem NIF e requisitos legais custa 14% de IVA e o custo em Imposto Industrial','Divergências de inventário são lidas como omissão de proveitos','Em importação, direitos e IEC são custo definitivo; só o IVA é dedutível','Descontos e devoluções regularizam-se por nota de crédito, nunca destruindo a factura'],
  q:{p:'Um retalhista no regime de exclusão compra mercadoria por 1.000.000 Kz mais 140.000 de IVA. Qual é o custo de aquisição?',o:['1.000.000 Kz','1.140.000 Kz','860.000 Kz','Depende do preço de venda'],r:1,
   e:'No regime de exclusão não há direito à dedução, pelo que o IVA suportado entra no custo: 1.140.000 Kz. No regime geral, o custo seria 1.000.000 e os 140.000 seriam deduzidos no apuramento — é esta diferença que separa duas margens com o mesmo preço de venda.'}},

 {t:'Restauração e hotelaria',min:'7 min',
  c:`<p>É um sector de muitas transacções pequenas, muito pessoal e stock perecível — três coisas que a fiscalidade trata com severidade.</p>
  <p><b>Facturação.</b> Cada consumo gera documento, emitido por software certificado. Em estabelecimentos com grande volume, a tentação de emitir um documento agregado no fim do dia é forte e é errada: a comunicação dos documentos à administração assenta na emissão individual e sequencial. Faltas de sequência são o primeiro sinal que uma inspecção procura.</p>
  <p><b>Bebidas alcoólicas.</b> Entram no estabelecimento já com <b>Imposto Especial de Consumo</b> incluído no preço, e na importação esse IEC integrou a base sobre a qual se calculou o IVA. O IEC não é dedutível — é custo definitivo. Quem forma o preço da carta somando apenas IVA à factura do fornecedor está a subestimar o custo real.</p>
  <p><b>Pessoal.</b> É o sector com maior rotatividade e mais trabalho a tempo parcial e sazonal. Cada colaborador processado gera <b>IRT</b> pela tabela e <b>INSS</b> de 3% mais 8%. Trabalhadores não declarados são a exposição mais séria: além do imposto e das contribuições em falta, há responsabilidade laboral e o risco de o custo com pessoal ser desconsiderado por falta de suporte documental.</p>
  <p><b>Gorjetas e serviço.</b> Valores entregues ao pessoal por conta do estabelecimento têm natureza remuneratória e devem ser tratados como tal no processamento. Distribuir informalmente não retira a natureza do rendimento.</p>
  <p><b>Quebras.</b> Produtos deteriorados, fora de prazo ou consumidos internamente têm de ser documentados com registo de quebra. Sem esse registo, a diferença entre compras e vendas é lida como venda não facturada.</p>`,
  k:['Emissão individual e sequencial por software certificado; documentos agregados no fim do dia não servem','O IEC das bebidas é custo definitivo e não dedutível — entra na formação do preço','Alta rotatividade não dispensa processamento com IRT e INSS de 3% + 8%','Gorjetas distribuídas pelo estabelecimento têm natureza remuneratória','Quebras e consumos internos exigem registo documentado'],
  q:{p:'Porque é que uma garrafa importada custa mais do que a soma linear das taxas sugere?',o:['Porque há uma taxa adicional de restauração','Porque o IEC entra na base de cálculo do IVA na importação','Porque o IVA é de 20% nas bebidas','Porque os direitos são dedutíveis'],r:1,
   e:'Na importação, o valor aduaneiro é acrescido dos direitos e do IEC, e o IVA incide sobre esse total. Somar 15% de direitos, 10% de IEC e 14% de IVA como se fossem paralelos subestima o encargo real.'}},

 {t:'Construção e imobiliário',min:'8 min',
  c:`<p>Dois negócios diferentes debaixo do mesmo chapéu: quem constrói e presta serviços, e quem detém e transacciona imóveis. A fiscalidade trata-os de forma distinta.</p>
  <p><b>Empreitadas.</b> São prestações de serviços, logo sujeitas a <b>retenção na fonte de 6,5%</b> quando o dono da obra tem contabilidade organizada. Em obras longas, a retenção acumula ao longo de meses e é dedutível ao Imposto Industrial do exercício — mas é tesouraria que fica no Estado entretanto. Um empreiteiro que orçamenta pelo valor facturado e não pelo valor recebido tem um problema de caixa desde o primeiro auto de medição.</p>
  <p><b>Subempreitadas.</b> O empreiteiro que subcontrata passa a ser ele o substituto tributário: retém 6,5% ao subempreiteiro residente. É uma das cadeias onde mais retenções se perdem, porque o pagamento é feito por medição e frequentemente fora do circuito normal de facturação.</p>
  <p><b>Materiais e equipamento importado.</b> Aplica-se a cascata aduaneira. Equipamentos industriais podem beneficiar da taxa reduzida de IVA de 5%, quando importados ou transmitidos pelo fabricante e com aprovação da AGT — o que exige requerimento prévio, não se aplica automaticamente.</p>
  <p><b>Detenção de imóveis.</b> O <b>Imposto Predial</b> incide sobre o valor patrimonial, à taxa de 0,5% sobre o excedente de 5.000.000 Kz, e 0,6% nos terrenos para construção. Prédios desocupados ou sem aproveitamento efectivo sofrem agravamento de 50% — uma norma dirigida precisamente à retenção especulativa de terreno urbano.</p>
  <p><b>Arrendamento e transmissão.</b> No arrendamento, tributa-se 25% sobre 60% da renda, o que dá 15% efectivos, com retenção pelo inquilino que tenha contabilidade organizada. Na transmissão, a taxa é de 2% e o comprovativo de pagamento é condição da escritura. O OGE 2026 reduziu em 50% a taxa nas transmissões de imóveis habitacionais de valor superior a 40 milhões e até 100 milhões de kwanzas.</p>`,
  k:['Empreitadas sofrem retenção de 6,5%; orçamentar pelo recebido, não pelo facturado','Quem subcontrata torna-se substituto tributário do subempreiteiro','Taxa reduzida de IVA de 5% em equipamentos industriais exige aprovação prévia da AGT','Prédios desocupados ou sem aproveitamento têm agravamento de 50%','Sem comprovativo de pagamento do imposto não há escritura'],
  q:{p:'Um empreiteiro subcontrata 20.000.000 Kz de serviços a um subempreiteiro residente. Que obrigação tem?',o:['Nenhuma, quem retém é o dono da obra','Reter 6,5%, ou seja, 1.300.000 Kz, e entregá-los ao Estado','Reter 15% por ser subcontratação','Apenas comunicar à AGT'],r:1,
   e:'A obrigação de reter recai sobre quem paga o serviço. Ao subcontratar, o empreiteiro assume a posição de substituto tributário perante o subempreiteiro — em paralelo com a retenção que ele próprio sofre do dono da obra.'}},

 {t:'Transportes e logística',min:'7 min',
  c:`<p>Sector de capital intensivo, com frota, combustível e operações que atravessam fronteiras — cada uma dessas três coisas tem um tratamento próprio.</p>
  <p><b>Frota.</b> A aquisição de veículos gera <b>direitos aduaneiros</b> na importação, <b>IVM</b> anual pela propriedade e amortizações sujeitas às taxas máximas legais. Amortizar acima do limite é uma das correcções mais comuns no sector, e é uma diferença temporária: acresce agora e reverte depois, mas obriga a controlo por bem.</p>
  <p><b>Viaturas de turismo.</b> Merecem atenção separada. Em regra, o IVA suportado na sua aquisição e nos encargos associados está <b>excluído do direito à dedução</b>, ao contrário do que sucede com veículos afectos à actividade de transporte propriamente dita. Classificar mal um veículo na frota tem consequências que se repetem todos os meses.</p>
  <p><b>Combustível.</b> A dedutibilidade do IVA de combustíveis segue condições próprias e não é automática. É uma rubrica de valor elevado e recorrente, pelo que um erro de enquadramento aqui não é pequeno — multiplica-se por doze meses e por toda a frota.</p>
  <p><b>Serviços internacionais.</b> Transporte com origem ou destino fora de Angola pode qualificar como operação isenta com direito a dedução, o que coloca a empresa numa posição estruturalmente credora de IVA: deduz nas compras e não liquida nas vendas. É uma situação legítima, mas exige gestão activa do reporte e, eventualmente, do pedido de reembolso.</p>
  <p><b>Fornecedores estrangeiros.</b> Fretes internacionais, seguros e serviços de agenciamento contratados a não residentes accionam a retenção de <b>15%</b>, o IVA autoliquidado e, na transferência, a <b>Contribuição Especial sobre Operações Cambiais</b>. É por isso que um contrato de logística internacional se orçamenta em três camadas, não numa.</p>`,
  k:['Amortizações da frota sujeitas às taxas máximas legais — correcção temporária frequente','Viaturas de turismo estão em regra excluídas do direito à dedução do IVA','A dedutibilidade do IVA dos combustíveis segue condições próprias e não é automática','Transporte internacional pode gerar posição credora estrutural de IVA','Serviços contratados a não residentes accionam retenção, IVA autoliquidado e CEOC'],
  q:{p:'Uma transportadora paga 40.000.000 Kz de frete a um operador estrangeiro sem estabelecimento estável. Quantas camadas fiscais deve orçamentar?',o:['Uma: apenas o IVA','Duas: retenção e IVA','Três: retenção de 15%, IVA autoliquidado e CEOC sobre a transferência','Nenhuma, é operação internacional'],r:2,
   e:'A retenção de 15% reduz o valor transferido; sobre o montante efectivamente transferido incide a CEOC; e o IVA é autoliquidado pelo adquirente, sendo neutro apenas se houver direito integral à dedução.'}},

 {t:'Serviços profissionais e tecnologia',min:'7 min',
  c:`<p>Sector de baixa intensidade de capital e alta intensidade de retenções. O padrão é quase sempre o mesmo: muitos clientes com contabilidade organizada e, por isso, muito imposto pago antecipadamente.</p>
  <p><b>A questão da tesouraria.</b> Cada factura a um cliente empresarial sofre <b>6,5% de retenção</b>. Ao longo do ano, essas retenções somam-se ao <b>pagamento provisório de 2%</b> de Agosto, e é frequente que o total exceda o imposto devido no exercício. O resultado é um crédito — um activo sem liquidez, imobilizado no Estado durante meses. Antecipar isto permite dimensionar o pagamento provisório e não deixar caixa parada.</p>
  <p><b>Profissionais individuais.</b> Quem exerce a título individual enquadra-se no <b>Grupo B</b> do IRT — profissionais liberais, administradores e gerentes — com retenção de 6,5% pelas entidades com contabilidade organizada. O <b>Grupo C</b> aplica-se aos trabalhadores independentes e pequenos operadores, com a taxa de 6,5% sobre vendas não sujeitas a retenção para quem facturou até 10.000.000 Kz no exercício anterior.</p>
  <p><b>Software e ferramentas estrangeiras.</b> É aqui que o sector mais falha. Subscrições de plataformas, licenças e serviços em nuvem pagos ao exterior levantam uma questão de <b>qualificação</b>: numa licença típica, o titular conserva a propriedade intelectual e o utilizador adquire apenas um direito limitado e não exclusivo de uso, o que aproxima o pagamento da lógica dos royalties e não da prestação de serviços. A qualificação determina a taxa de retenção e o tratamento em IVA — e resolve-se lendo o contrato, não a factura.</p>
  <p><b>Custos que sustentam a actividade.</b> Num negócio sem stock nem imobilizado pesado, os custos aceites são sobretudo pessoal, instalações, equipamento informático, formação e deslocações. Cada um deles precisa de documento válido em nome da empresa. É um sector onde a margem é alta e, por isso, cada custo desconsiderado custa 25% em imposto.</p>`,
  k:['Muitos clientes empresariais significa muito imposto adiantado por retenção','Retenções mais pagamento provisório podem exceder o imposto devido e gerar crédito sem liquidez','Grupo B: profissionais liberais, administradores e gerentes, com retenção de 6,5%','Software adquirido ao exterior levanta questão de qualificação antes do cálculo','Margem alta significa que cada custo desconsiderado custa 25%'],
  q:{p:'Uma consultora factura 100.000.000 Kz, quase tudo a clientes com contabilidade organizada. O que deve antecipar?',o:['Não terá imposto a pagar','Acumulará 6.500.000 Kz de retenções que, com o pagamento provisório, podem exceder o imposto devido','Ficará isenta de Imposto Industrial','Passará ao regime simplificado'],r:1,
   e:'A 6,5%, as retenções sofridas somam 6.500.000 Kz. Juntando o pagamento provisório de 2% sobre as vendas do primeiro semestre, é plausível que o total ultrapasse o imposto do exercício — gerando crédito, que é tesouraria imobilizada e não uma poupança.'}},

 {t:'Agricultura e agro-indústria',min:'7 min',
  c:`<p>É o sector com o tratamento fiscal mais favorável do sistema angolano, e a razão é declarada: reduzir a dependência das importações alimentares e alargar a base produtiva não petrolífera.</p>
  <p><b>Taxa reduzida.</b> As actividades exclusivamente agrícolas, aquícolas, apícolas, avícolas, piscatórias, silvícolas e pecuárias são tributadas em Imposto Industrial à taxa de <b>10%</b>, em vez dos 25% da taxa geral. A palavra "exclusivamente" é operativa: uma empresa com actividades mistas tem de conseguir separar contabilisticamente o que pertence a cada uma, sob pena de a totalidade ser tributada à taxa geral.</p>
  <p><b>Infra-estruturas.</b> O OGE 2026 mantém a dedutibilidade dos custos incorridos pelos sectores agrícola e pecuário em infra-estruturas necessárias à produção e ao escoamento, por um período de <b>cinco anos</b>, mediante <b>aprovação prévia da AGT</b>. O benefício não é automático: exige requerimento e acto de aprovação em arquivo. Sem esse acto, a dedução é desconsiderada com juros e multa.</p>
  <p><b>Grupo C do IRT.</b> Os contribuintes do Grupo C que exerçam actividades agrícolas, silvícolas, pecuárias ou piscatórias com volume de negócios superior a 10.000.000 Kz são tributados à taxa de <b>10%</b>. Abaixo desse limiar aplica-se a taxa de 6,5% sobre vendas não sujeitas a retenção.</p>
  <p><b>O problema do documento.</b> É a fragilidade estrutural do sector. Muita compra é feita a pequenos produtores sem estrutura documental, e sem documento válido o custo não é aceite. Uma empresa agro-industrial pode ter custos reais de aquisição de matéria-prima que não consegue deduzir, o que anula na prática a vantagem da taxa de 10%. Resolver isto — através de mecanismos de regularização documental junto dos fornecedores — vale mais do que qualquer optimização fiscal.</p>
  <p><b>Sazonalidade.</b> A receita concentra-se em campanhas e o calendário fiscal não: as obrigações mensais correm todo o ano e o pagamento provisório de Agosto pode cair fora da colheita. É um desencontro de tesouraria que se planeia com um ano de antecedência.</p>`,
  k:['Taxa de Imposto Industrial de 10% para actividades exclusivamente do sector primário','Dedutibilidade de infra-estruturas de produção e escoamento por cinco anos, com aprovação prévia da AGT','Grupo C do sector acima de 10.000.000 Kz é tributado a 10%','Compras a produtores sem documento válido anulam na prática a vantagem da taxa reduzida','A sazonalidade da receita não altera o calendário fiscal'],
  q:{p:'Uma empresa agro-industrial deduz custos com infra-estruturas de escoamento sem ter requerido aprovação. Qual é o desfecho?',o:['A dedução mantém-se por estar prevista na lei','A dedução é desconsiderada, com juros e multa','Aplica-se metade do benefício','Converte-se em crédito fiscal'],r:1,
   e:'O benefício depende de aprovação prévia da AGT. Sem o acto que o titula, a administração desconsidera a dedução e liquida o imposto correspondente, acrescido de juros compensatórios e multa — o mesmo que sucede com qualquer benefício usufruído sem título.'}},

 {t:'Organizações sem fins lucrativos',min:'6 min',
  c:`<p>Associações, fundações, ONG e organismos internacionais operam num mal-entendido persistente: o de que não ter fins lucrativos equivale a não ter obrigações fiscais. Não equivale.</p>
  <p><b>O que é diferente.</b> O Imposto Industrial incide sobre lucros de actividades comerciais e industriais. Uma organização que se limita a receber donativos e a aplicá-los no seu objecto estatutário não gera lucro tributável nesse sentido — mas o Código prevê o enquadramento de fundações, associações e fundos autónomos, e há condições a verificar. A isenção, quando existe, é isenção de imposto sobre o rendimento; não é dispensa de obrigações.</p>
  <p><b>O que é exactamente igual.</b> A organização é <b>substituto tributário</b> como qualquer empresa. Paga salários, logo retém <b>IRT</b> e entrega <b>INSS</b> de 3% mais 8%. Contrata serviços, logo retém <b>6,5%</b> a prestadores residentes e <b>15%</b> a não residentes. Arrenda instalações, logo retém <b>Imposto Predial</b>. Estas obrigações não têm qualquer relação com a natureza lucrativa ou não da entidade — decorrem de ela pagar.</p>
  <p><b>Pessoal estrangeiro.</b> Estão isentos de IRT os rendimentos do pessoal estrangeiro ao serviço de organizações internacionais e de organizações não governamentais <b>reconhecidas pela AGT</b>. O reconhecimento é o elemento decisivo: sem ele, a isenção não opera, e o pessoal nacional está sujeito às regras gerais em qualquer caso.</p>
  <p><b>Actividades acessórias.</b> Muitas organizações desenvolvem actividades geradoras de receita — formação paga, venda de publicações, prestação de serviços. Essas actividades podem ter enquadramento tributário próprio, incluindo em IVA, e devem ser segregadas contabilisticamente da actividade estatutária. Misturar as duas é a origem mais frequente de correcções neste sector.</p>
  <p><b>Obrigações declarativas.</b> Subsistem. Declaração de início de actividade, declarações periódicas quando aplicáveis, entrega de retenções e declaração anual. Não declarar por se entender isento é uma infracção autónoma, punida independentemente de haver ou não imposto a pagar.</p>`,
  k:['Ausência de fim lucrativo não é dispensa de obrigações declarativas','A organização é substituto tributário: retém IRT, INSS, 6,5% e 15% como qualquer empregador','A isenção de IRT do pessoal estrangeiro depende de reconhecimento da entidade pela AGT','Actividades geradoras de receita devem ser segregadas da actividade estatutária','Não declarar por se julgar isento é infracção autónoma'],
  q:{p:'Uma ONG paga 8.000.000 Kz a um consultor residente. Que obrigação tem?',o:['Nenhuma, por não ter fins lucrativos','Reter 6,5%, ou seja, 520.000 Kz, e entregá-los ao Estado','Reter apenas se ultrapassar 10.000.000 Kz','Comunicar sem reter'],r:1,
   e:'A obrigação de retenção decorre do acto de pagar, não da natureza da entidade pagadora. Uma organização sem fins lucrativos é substituto tributário exactamente como uma empresa, e responde pelo imposto que devia ter retido.'}}
]}];

let tAtual=0;
function pintarTrilhas(){
  document.getElementById('trilhabar').innerHTML=TRILHAS.map((t,i)=>{
    const f=t.mods.filter((m,j)=>E.feitos.includes(i+'-'+j)).length;
    return `<button data-t="${i}" aria-current="${i===tAtual}"><b>${t.nome}</b><span>${t.sub} · ${f}/${t.mods.length} concluídos</span></button>`;
  }).join('');
  document.querySelectorAll('#trilhabar button').forEach(b=>b.onclick=()=>{tAtual=+b.dataset.t;pintarTrilhas();pintarModulos();});
}
function pintarModulos(){
  const t=TRILHAS[tAtual];
  document.getElementById('modulos').innerHTML=t.mods.map((m,j)=>{
    const id=tAtual+'-'+j,feito=E.feitos.includes(id);
    return `<div class="modulo ${feito?'feito':''}" id="m${id}">
     <button onclick="toggleMod('${id}')">
      <div class="num">${feito?'✓':j+1}</div>
      <div class="tit">${m.t}</div>
      <div class="meta">${m.min}</div>
     </button>
     <div class="corpo">
      ${m.c}
      <h5>Pontos-chave</h5>
      <ul class="chaves">${m.k.map(x=>`<li>${x}</li>`).join('')}</ul>
      <div class="check">
       <div class="q">${m.q.p}</div>
       <div class="ops">${m.q.o.map((o,k)=>`<button onclick="respMod('${id}',${k},${m.q.r},this)">${o}</button>`).join('')}</div>
       <div class="exp" id="e${id}">${m.q.e}</div>
      </div>
     </div>
    </div>`;
  }).join('');
}
window.toggleMod=id=>document.getElementById('m'+id).classList.toggle('aberto');
window.respMod=(id,k,r,btn)=>{
  const cx=btn.closest('.ops');
  cx.querySelectorAll('button').forEach((b,i)=>{b.disabled=true;if(i===r)b.classList.add('certo');});
  if(k!==r)btn.classList.add('errado');
  document.getElementById('e'+id).classList.add('on');
  if(!E.feitos.includes(id)){
    E.feitos.push(id);
    addXP(k===r?25:10);
    ganhar('b1');
    const [ti]=id.split('-');
    const todos=TRILHAS[+ti].mods.every((m,j)=>E.feitos.includes(ti+'-'+j));
    if(todos)ganhar('b2');
    gravar();
    document.getElementById('m'+id).classList.add('feito');
    document.querySelector('#m'+id+' .num').textContent='✓';
    pintarTrilhas();
  }
};
pintarTrilhas();pintarModulos();

/* ==================== SIMULADORES ==================== */
let simsAtivos=false;
function usouSim(n){if(!simsAtivos)return;if(!E.sims.includes(n)){E.sims.push(n);addXP(10);if(E.sims.length>=3)ganhar('b3');gravar();}}

/* 1 — salário líquido */
function sim1(){
  const base=num(document.getElementById('s1base')),tr=num(document.getElementById('s1tr')),al=num(document.getElementById('s1al'));
  const bruto=base+tr+al;
  const trTrib=Math.max(0,tr-30000),alTrib=Math.max(0,al-30000);
  const sujeito=base+trTrib+alTrib;
  const inss=bruto*.03;
  const mc=Math.max(0,sujeito-inss);
  const{irt,esc}=calcIRT(mc);
  const liq=bruto-inss-irt;
  document.getElementById('s1res').innerHTML=`
   <div class="l"><span>Remuneração bruta</span><span>${kz(bruto)}</span></div>
   <div class="l"><span>Componentes excluídas de tributação</span><span>− ${kz(Math.min(tr,30000)+Math.min(al,30000))}</span></div>
   <div class="l"><span>INSS do trabalhador (3%)</span><span>− ${kz(inss)}</span></div>
   <div class="l"><span>Matéria colectável do IRT</span><span>${kz(mc)}</span></div>
   <div class="l"><span>Escalão aplicável</span><span>${esc.lbl}${esc.taxa?' · '+(esc.taxa*100).toString().replace('.',',')+'%':''}</span></div>
   <div class="l"><span>IRT a reter</span><span>− ${kz(irt)}</span></div>
   <div class="big"><span>Salário líquido</span><b>${kz(liq)}</b></div>
   <div class="l" style="margin-top:8px"><span>Taxa efectiva sobre o bruto</span><span>${bruto?((irt+inss)/bruto*100).toFixed(1).replace('.',',')+'%':'0%'}</span></div>`;
  usouSim(1);
}
['s1base','s1tr','s1al'].forEach(id=>moeda(document.getElementById(id),sim1));sim1();

/* 2 — custo de contratar */
function sim2(){
  const base=num(document.getElementById('s2base')),m=+document.getElementById('s2meses').value;
  const patr=base*.08,mensal=base+patr;
  document.getElementById('s2res').innerHTML=`
   <div class="l"><span>Salário bruto do colaborador</span><span>${kz(base)}</span></div>
   <div class="l"><span>INSS a cargo da empresa (8%)</span><span>+ ${kz(patr)}</span></div>
   <div class="big"><span>Custo mensal</span><b>${kz(mensal)}</b></div>
   <div class="l" style="margin-top:10px"><span>Custo anual (${m} meses)</span><span>${kz(mensal*m)}</span></div>
   <div class="l"><span>Sobrecusto face ao salário anunciado</span><span>+ ${((mensal/base-1)*100).toFixed(1).replace('.',',')}%</span></div>`;
  usouSim(2);
}
moeda(document.getElementById('s2base'),sim2);document.getElementById('s2meses').onchange=sim2;sim2();

/* 3 — IVA */
function sim3(){
  const v=num(document.getElementById('s3v')),c=num(document.getElementById('s3c')),t=+document.getElementById('s3t').value/100;
  const liqu=v*t,ded=c*t,saldo=liqu-ded;
  document.getElementById('s3res').innerHTML=`
   <div class="l"><span>IVA liquidado nas vendas</span><span>${kz(liqu)}</span></div>
   <div class="l"><span>IVA dedutível nas compras</span><span>− ${kz(ded)}</span></div>
   <div class="big"><span>${saldo>=0?'IVA a entregar':'Crédito de imposto'}</span><b style="color:${saldo>=0?'var(--selo)':'var(--kwanza)'}">${kz(Math.abs(saldo))}</b></div>
   <div class="l" style="margin-top:10px"><span>Valor total facturado ao cliente</span><span>${kz(v+liqu)}</span></div>
   <div class="nota" style="margin-top:10px">${saldo>=0?'Este valor não é custo da empresa: é imposto cobrado ao cliente e devido ao Estado. Reserva-o assim que o receberes.':'Suportaste mais imposto do que liquidaste. O saldo reporta-se para o período seguinte ou pode ser objecto de pedido de reembolso.'}</div>`;
  usouSim(3);
}
['s3v','s3c'].forEach(id=>moeda(document.getElementById(id),sim3));document.getElementById('s3t').onchange=sim3;sim3();

/* 4 — Imposto Industrial */
function sim4(){
  const p=num(document.getElementById('s4p')),c=num(document.getElementById('s4c')),n=num(document.getElementById('s4n')),t=+document.getElementById('s4t').value/100;
  const res=p-c,lt=res+n,imp=Math.max(0,lt*t),prov=p/2*.02;
  document.getElementById('s4res').innerHTML=`
   <div class="l"><span>Resultado contabilístico</span><span>${kz(res)}</span></div>
   <div class="l"><span>Acréscimo de custos não dedutíveis</span><span>+ ${kz(n)}</span></div>
   <div class="l"><span>Lucro tributável</span><span>${kz(lt)}</span></div>
   <div class="l"><span>Taxa aplicável</span><span>${(t*100)}%</span></div>
   <div class="big"><span>Imposto do exercício</span><b>${kz(imp)}</b></div>
   <div class="l" style="margin-top:10px"><span>Pagamento provisório estimado (2% de metade das vendas)</span><span>${kz(prov)}</span></div>
   <div class="l"><span>Saldo a pagar na declaração anual</span><span>${kz(Math.max(0,imp-prov))}</span></div>
   <div class="l"><span>Custo dos ${kz(n)} sem documento</span><span>${kz(n*t)} de imposto adicional</span></div>`;
  usouSim(4);
}
['s4p','s4c','s4n'].forEach(id=>moeda(document.getElementById(id),sim4));document.getElementById('s4t').onchange=sim4;sim4();

/* 5 — Predial arrendamento */
function sim5(){
  const r=num(document.getElementById('s5r')),ano=r*12,mc=ano*.6,imp=mc*.25;
  document.getElementById('s5res').innerHTML=`
   <div class="l"><span>Renda anual bruta</span><span>${kz(ano)}</span></div>
   <div class="l"><span>Dedução presumida de despesas (40%)</span><span>− ${kz(ano*.4)}</span></div>
   <div class="l"><span>Matéria colectável (60%)</span><span>${kz(mc)}</span></div>
   <div class="l"><span>Taxa</span><span>25%</span></div>
   <div class="big"><span>Imposto Predial anual</span><b>${kz(imp)}</b></div>
   <div class="l" style="margin-top:10px"><span>Equivalente mensal</span><span>${kz(imp/12)}</span></div>
   <div class="l"><span>Taxa efectiva sobre a renda bruta</span><span>15%</span></div>
   <div class="l"><span>Renda líquida de imposto por mês</span><span>${kz(r-imp/12)}</span></div>`;
  usouSim(5);
}
moeda(document.getElementById('s5r'),sim5);sim5();

/* 6 — diagnóstico */
function sim6(){
  const v=num(document.getElementById('s6v')),f=document.getElementById('s6f').value,s=document.getElementById('s6s').value;
  let iva,ivaDet;
  if(v<25000000){iva='Regime de exclusão do IVA';ivaDet='Não liquidas IVA nas facturas e não deduzes o IVA suportado. Atenção ao Imposto de Selo de 1% sobre o recibo de quitação, aplicável a operações isentas sem direito a dedução.';}
  else if(v<350000000){iva='Regime simplificado do IVA';ivaDet='Não cobras IVA ao cliente. Pagas 7% sobre o volume de negócios efectivamente recebido e deduzes apenas 10% do IVA suportado em compras a fornecedores do regime geral; os restantes 90% são custo dedutível em Imposto Industrial. Declaração simplificada mensal, por via electrónica.';}
  else{iva='Regime geral do IVA';ivaDet='Liquidas 14% nas facturas, deduzes o IVA suportado e entregas a diferença. Declaração periódica e pagamento até ao último dia do mês seguinte.';}
  const taxa=s==='agri'?'10%':s==='esp'?'35%':'25%';
  const ii=(f==='soc'||v>=350000000)?'Regime Geral do Imposto Industrial':'Regime Simplificado do Imposto Industrial';
  const prazo=ii.includes('Geral')?'Declaração Modelo 1 até 31 de Maio':'Declaração Modelo 2 até ao último dia útil de Abril';
  document.getElementById('s6res').innerHTML=`
   <div style="margin-bottom:14px"><span class="pill">${iva}</span><span class="pill">${ii}</span><span class="pill">Taxa de II: ${taxa}</span></div>
   <div class="l"><span>Volume de negócios anual</span><span>${kz(v)}</span></div>
   <div class="l"><span>Prazo declarativo anual</span><span style="text-align:right;font-family:var(--corpo);font-weight:400">${prazo}</span></div>
   <div class="l"><span>Pagamento provisório de 2%</span><span>${ii.includes('Geral')?'Sim, até ao último dia útil de Agosto':'Não aplicável'}</span></div>
   <div class="nota" style="margin-top:12px"><b>O que isto significa.</b> ${ivaDet}</div>`;
  usouSim(6);
}
moeda(document.getElementById('s6v'),sim6);
document.getElementById('s6f').onchange=sim6;document.getElementById('s6s').onchange=sim6;sim6();

/* ==================== CALENDÁRIO ==================== */
const PERFIS=['Todos','Trabalhador','Empreendedor','Empresa'];
const MESES=[
 {m:'Janeiro',o:[
  {p:['Empreendedor','Empresa'],t:'<b>IVA</b> de Dezembro — declaração e pagamento até ao último dia'},
  {p:['Empresa','Empreendedor'],t:'<b>IRT retido</b> e <b>retenções de 6,5%</b> de Dezembro'},
  {p:['Empresa'],t:'<b>INSS</b> de Dezembro — até ao dia 10'},
  {p:['Empresa','Empreendedor'],t:'Início do novo exercício económico: confirmar enquadramento em IVA face ao volume de negócios do ano anterior'}]},
 {m:'Fevereiro',o:[
  {p:['Empreendedor','Empresa'],t:'<b>IVA</b>, <b>IRT retido</b>, <b>retenções</b> e <b>Imposto de Selo</b> de Janeiro'},
  {p:['Empresa'],t:'<b>INSS</b> de Janeiro — até ao dia 10'},
  {p:['Empresa'],t:'Encerramento de contas do exercício anterior — trabalho preparatório'}]},
 {m:'Março',o:[
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Fevereiro'},
  {p:['Empresa'],t:'Aprovação de contas e preparação do dossier fiscal'},
  {p:['Trabalhador','Empresa'],t:'<b>IVM</b> — pagamento do imposto sobre veículos, conforme regulamentação anual'}]},
 {m:'Abril',o:[
  {p:['Empreendedor'],t:'<b>Imposto Industrial — Regime Simplificado</b>: Declaração Modelo 2 até ao último dia útil',d:true},
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Março'}]},
 {m:'Maio',o:[
  {p:['Empresa'],t:'<b>Imposto Industrial — Regime Geral</b>: Declaração Modelo 1 até 31 de Maio',d:true},
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Abril'}]},
 {m:'Junho',o:[
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Maio'},
  {p:['Empresa'],t:'Fecho do primeiro semestre — apurar as vendas que servem de base ao pagamento provisório'}]},
 {m:'Julho',o:[
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Junho'},
  {p:['Empresa'],t:'Cálculo do pagamento provisório de 2% sobre as vendas do 1.º semestre'}]},
 {m:'Agosto',o:[
  {p:['Empresa'],t:'<b>Pagamento provisório do Imposto Industrial</b>: 2% sobre as vendas do 1.º semestre, até ao último dia útil',d:true},
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Julho'}]},
 {m:'Setembro',o:[
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Agosto'},
  {p:['Empresa'],t:'Revisão intercalar: reconciliar IVA declarado com o volume de negócios contabilizado'}]},
 {m:'Outubro',o:[
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Setembro'},
  {p:['Empresa'],t:'Planeamento do último trimestre e estimativa do imposto do exercício'}]},
 {m:'Novembro',o:[
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Outubro'},
  {p:['Empresa'],t:'Regularização de inventários e de contas correntes antes do fecho'}]},
 {m:'Dezembro',o:[
  {p:['Trabalhador','Empresa'],t:'<b>Imposto Predial sobre a detenção</b>: liquidação anual até 31 de Dezembro',d:true},
  {p:['Empreendedor','Empresa'],t:'Obrigações mensais de Novembro'},
  {p:['Empresa'],t:'Fecho do exercício e inventário físico'}]}
];
let perfil='Todos';
document.getElementById('filtros').innerHTML=PERFIS.map(p=>`<button data-p="${p}" aria-current="${p===perfil}">${p}</button>`).join('');
function pintarCal(){
  const agora=new Date().getMonth();
  document.getElementById('cal').innerHTML=MESES.map((m,i)=>{
    const itens=m.o.filter(o=>perfil==='Todos'||o.p.includes(perfil));
    if(!itens.length)return '';
    return `<div class="mes ${i===agora?'agora':''}">
      <h4>${m.m}${i===agora?'<em>Mês actual</em>':''}</h4>
      <ul>${itens.map(o=>`<li>${o.d?'⬤ ':''}${o.t}</li>`).join('')}</ul>
    </div>`;
  }).join('');
}
document.querySelectorAll('#filtros button').forEach(b=>b.onclick=()=>{
  perfil=b.dataset.p;
  document.querySelectorAll('#filtros button').forEach(x=>x.setAttribute('aria-current',x.dataset.p===perfil));
  pintarCal();
});
pintarCal();

/* ==================== QUIZ ==================== */
const QUIZ=[
{n:1,p:'Qual é o limite de isenção do IRT para trabalhadores do Grupo A?',o:['100.000 Kz','120.000 Kz','150.000 Kz','200.000 Kz'],r:2,e:'O OGE 2026 elevou o limite de isenção de 100.000 para 150.000 Kz mensais.'},
{n:1,p:'Qual é a taxa geral do IVA em Angola?',o:['7%','10%','14%','17%'],r:2,e:'A taxa geral é de 14%. Existem ainda a taxa reduzida de 5% para equipamentos industriais e a de 2% em Cabinda.'},
{n:1,p:'Quanto desconta o trabalhador para a Segurança Social?',o:['3%','8%','11%','14%'],r:0,e:'O trabalhador contribui com 3% e a entidade empregadora com 8%, num total de 11% sobre a folha.'},
{n:1,p:'Quem administra os impostos e as alfândegas em Angola?',o:['O Banco Nacional de Angola','A Administração Geral Tributária','O Ministério da Economia','O INSS'],r:1,e:'A AGT resultou da fusão dos serviços de impostos com as alfândegas e concentra a administração de ambos.'},
{n:1,p:'O IVA é um imposto…',o:['directo, sobre o rendimento','indirecto, sobre o consumo','sobre o património','sobre o capital'],r:1,e:'É indirecto: incide sobre o consumo e transmite-se ao longo da cadeia até ao consumidor final.'},
{n:1,p:'Qual é a taxa geral do Imposto Industrial?',o:['10%','15%','25%','35%'],r:2,e:'A taxa geral é de 25%. Há 10% para o sector primário e 35% para banca, seguros, telecomunicações e petrolíferas angolanas.'},
{n:1,p:'Um contribuinte sem actividade num ano deve…',o:['não fazer nada','entregar declarações a zero','cancelar o NIF automaticamente','esperar pela AGT'],r:1,e:'A obrigação declarativa é autónoma da de pagar. A falta de declaração gera multa mesmo sem imposto devido.'},
{n:1,p:'Qual destes NÃO é um imposto?',o:['IRT','IVA','INSS','Imposto Predial'],r:2,e:'O INSS é uma contribuição para a segurança social, com contrapartida em prestações futuras — não um imposto.'},

{n:2,p:'Volume de negócios de 18 milhões de Kz no ano anterior. Regime de IVA?',o:['Exclusão','Simplificado','Geral','Isenção total'],r:0,e:'Abaixo dos 25 milhões aplica-se o regime de exclusão: não se liquida nem se deduz IVA.'},
{n:2,p:'No regime simplificado de IVA, qual é a taxa sobre o volume de negócios recebido?',o:['5%','7%','10%','14%'],r:1,e:'São 7%, com dedução limitada a 10% do IVA suportado em compras a fornecedores do regime geral.'},
{n:2,p:'Pagas 2.000.000 Kz de serviços a um prestador residente. Quanto retens?',o:['Nada','130.000 Kz (6,5%)','300.000 Kz (15%)','500.000 Kz (25%)'],r:1,e:'A retenção sobre serviços de entidades residentes é de 6,5%, ou seja, 130.000 Kz. A responsabilidade pela entrega é de quem paga.'},
{n:2,p:'Quando se entrega a Declaração Modelo 1 do Imposto Industrial?',o:['Até 31 de Março','Até ao último dia útil de Abril','Até 31 de Maio','Até 31 de Agosto'],r:2,e:'A Modelo 1, do Regime Geral, entrega-se até 31 de Maio. A Modelo 2, do Regime Simplificado, até ao último dia útil de Abril.'},
{n:2,p:'A factura emite-se…',o:['quando o cliente paga','no momento da transmissão do bem ou prestação do serviço','no fim do mês','quando o cliente pedir'],r:1,e:'O facto gerador é a operação, não o recebimento. A excepção é o regime de caixa, aplicável por opção e sujeito a condições.'},
{n:2,p:'Salário bruto de 350.000 Kz. Qual o escalão de IRT aplicável à matéria colectável?',o:['Isento','2.º escalão, 16%','3.º escalão, 18%','4.º escalão, 19%'],r:3,e:'Deduzidos os 3% de INSS (10.500 Kz), a matéria colectável fica em 339.500 Kz, dentro do 4.º escalão — de 300.001 a 500.000 Kz, à taxa de 19% com parcela fixa de 49.250 Kz.'},
{n:2,p:'Quanto cativa o Estado do IVA das facturas dos seus fornecedores?',o:['0%','50%','100%','Depende do valor'],r:2,e:'O Estado, os seus serviços e organismos cativam 100% do IVA. A banca, seguradoras e operadoras de telecomunicações cativam 50%.'},
{n:2,p:'Uma renda mensal de 500.000 Kz. Qual é o Imposto Predial anual?',o:['600.000 Kz','900.000 Kz','1.500.000 Kz','150.000 Kz'],r:1,e:'Renda anual de 6.000.000 × 60% = 3.600.000 de matéria colectável × 25% = 900.000 Kz. A taxa efectiva é de 15% sobre a renda bruta.'},

{n:3,p:'Resultado contabilístico de 50M, com 6M de custos não dedutíveis. Imposto à taxa geral?',o:['12,5 milhões','14 milhões','11 milhões','15,5 milhões'],r:1,e:'Lucro tributável = 50 + 6 = 56 milhões. A 25%, o imposto é de 14 milhões. Os custos não documentados custaram 1,5 milhões adicionais de imposto.'},
{n:3,p:'Serviço contratado a não residente sem estabelecimento estável. Retenção?',o:['6,5%','10%','15%','25%'],r:2,e:'A retenção é de 15%, além da eventual autoliquidação de IVA na importação de serviços. Convém fixar isto no contrato antes de pagar.'},
{n:3,p:'O que mudou no IAC com o OGE 2026?',o:['A taxa de 15% passou a 10%','Foi eliminada a taxa de 5%, passando esses rendimentos a 10%','O IAC foi extinto','Passou a haver isenção total de dividendos'],r:1,e:'A taxa de 5% aplicável a determinados rendimentos foi eliminada, passando a aplicar-se 10% — com impacto em juros, prémios de amortização e rendimentos de títulos.'},
{n:3,p:'Facturas 50M + IVA a uma seguradora. Que valor de IVA recebes?',o:['7 milhões','3,5 milhões','Zero','14 milhões'],r:1,e:'O IVA seria de 7 milhões, mas as seguradoras cativam 50%. Recebes 3,5 milhões e a seguradora entrega os outros 3,5 directamente ao Estado.'},
{n:3,p:'Operações entre empresas do mesmo grupo a preços fora de mercado expõem a empresa a…',o:['nada, é gestão interna','correcção por preços de transferência','perda do NIF','isenção automática'],r:1,e:'Aplica-se o princípio de plena concorrência. A administração pode corrigir a matéria colectável para o valor de mercado, e o ónus da documentação é da empresa.'},
{n:3,p:'Qual é a redução de Imposto Predial prevista no OGE 2026 para transmissões habitacionais?',o:['25% para imóveis até 20 milhões','50% para imóveis de 40 a 100 milhões','100% para primeira habitação','Não houve alteração'],r:1,e:'A taxa aplicável às transmissões de imóveis para fins habitacionais de valor superior a 40 milhões e até 100 milhões de Kz foi reduzida em 50%.'},
{n:3,p:'Qual é a taxa mínima de direitos aduaneiros fixada para 2026?',o:['2%','5%','10%','15%'],r:1,e:'Foi fixada em 5%, com excepção das mercadorias livres de impostos, das que beneficiem de benefícios fiscais e das importadas pelo Estado.'},
{n:3,p:'Sujeito passivo do regime geral de IVA que pratica operações exclusivamente isentas sem direito a dedução fica obrigado a…',o:['nada de adicional','Imposto de Selo de 7% sobre o recibo de quitação','pagar IVA a 14% na mesma','mudar para o regime simplificado'],r:1,e:'É a verba 23.3 da tabela anexa ao Código do Imposto de Selo. A taxa era de 1% antes do OGE 2023 e passou a 7%, com excepção do transporte aéreo internacional de passageiros e da locação de imóveis, que se mantêm em 1%. O imposto pago é custo dedutível em sede de imposto sobre o rendimento.'},

{n:4,p:'Qual é o prazo geral de caducidade do direito à liquidação de tributos?',o:['3 anos','5 anos','8 anos','10 anos'],r:1,e:'O prazo geral é de 5 anos, alargado para 10 anos quando o retardamento da liquidação tenha resultado de crime tributário.'},
{n:4,p:'Qual é o prazo para apresentar reclamação administrativa da liquidação?',o:['15 dias','30 dias','45 dias','60 dias'],r:1,e:'São 30 dias contados da notificação. Ao fim de 45 dias sem resposta, considera-se omitido o dever de resposta para efeitos dos meios seguintes.'},
{n:4,p:'Qual é o prazo do direito de audição prévia em procedimento de inspecção?',o:['10 dias','15 dias','30 dias','45 dias'],r:2,e:'São 30 dias, e a notificação deve ser acompanhada do projecto de decisão ou do relatório de inspecção — o que permite responder com conhecimento dos fundamentos.'},
{n:4,p:'Contratas um serviço a não residente por 85.000.000 Kz líquidos garantidos. Qual é o valor bruto a considerar?',o:['85.000.000','97.750.000','100.000.000','102.000.000'],r:2,e:'Com retenção de 15%, o bruto é 85.000.000 ÷ 0,85 = 100.000.000 Kz. A retenção de 15.000.000 passa a ser encargo efectivo da empresa angolana — daí a importância de fixar no contrato quem suporta o imposto.'},
{n:4,p:'Que meio se usa para invocar que a dívida já estava paga, dentro de uma execução fiscal?',o:['Impugnação judicial','Oposição à execução','Recurso hierárquico','Reclamação administrativa'],r:1,e:'A oposição discute a exigibilidade da dívida — pagamento, prescrição, ilegitimidade do executado. A impugnação discute a legalidade do acto tributário. Usar o meio errado leva à rejeição sem apreciação do mérito.'},
{n:4,p:'Vendas com direito a dedução de 70M e isentas sem direito a dedução de 30M. Qual é o pro rata?',o:['30%','43%','70%','100%'],r:2,e:'70 ÷ (70 + 30) = 70%. Do IVA suportado em recursos de utilização mista, deduzem-se 70%, com arredondamento para a unidade superior. A alternativa é a afectação real, em regra mais vantajosa quando é possível identificar o destino de cada recurso.'},
{n:4,p:'Uma provisão não aceite fiscalmente gera que tipo de diferença?',o:['Permanente','Temporária','Nenhuma','Depende da taxa aplicável'],r:1,e:'É temporária: acresce agora e reverte quando o gasto se concretiza e passa a ser aceite. Multas e despesas não documentadas, essas, são diferenças permanentes e nunca revertem.'},
{n:4,p:'Que benefício existe no pagamento espontâneo da dívida dentro de 15 dias?',o:['Perdão total da multa','Redução de 30% dos juros compensatórios','Suspensão automática da execução','Isenção de juros de mora'],r:1,e:'A regularização espontânea dentro de 15 dias permite uma redução de 30% do montante devido a título de juros compensatórios — um dos poucos mecanismos de mitigação disponíveis depois do incumprimento.'},
{n:4,p:'A partir de que montante de exoneração é exigida confirmação do escalão superior da AT?',o:['1.000.000 Kz','5.000.000 Kz','10.000.000 Kz','50.000.000 Kz'],r:2,e:'Quando a reclamação é atendida e dela resulta exoneração superior a 10.000.000 Kz, a decisão do Chefe de Repartição Fiscal tem de ser confirmada pelo escalão superior, sob pena de nulidade.'},
{n:4,p:'Abaixo de que valor a administração não procede a liquidação oficiosa ou adicional?',o:['100 Kz','1.000 Kz','10.000 Kz','100.000 Kz'],r:1,e:'É o mínimo de tributação: não há liquidação oficiosa ou adicional quando o agregado do quantitativo for inferior a 1.000 Kz.'},
{n:4,p:'Que consequência tem a recusa injustificada de colaboração numa inspecção?',o:['Apenas uma coima fixa','Legitima o recurso a métodos indirectos de determinação da matéria colectável','Suspende o procedimento','Anula a ordem de serviço'],r:1,e:'Os métodos indirectos substituem a base real por estimativas a partir de indicadores, e o ónus de demonstrar o excesso passa a recair sobre o contribuinte. É o cenário mais desfavorável de todo o procedimento.'},
{n:4,p:'Até que limite temporal se contam juros de mora sobre uma dívida tributária?',o:['2 anos','5 anos','10 anos','Sem limite'],r:1,e:'Os juros de mora contam-se até ao limite de 5 anos, por cada mês ou fracção, e não são devidos juros sobre juros da mesma natureza, ainda que vencidos.'},
{n:2,p:'Preço de balcão de 11.400 Kz com IVA incluído, no regime geral. Qual é a receita?',o:['11.400 Kz','10.000 Kz','9.804 Kz','8.772 Kz'],r:1,e:'Divide-se por 1,14. A receita é 10.000 Kz e os restantes 1.400 Kz são IVA do Estado. Tratar o total como receita infla o resultado e esconde uma dívida fiscal.'},
{n:2,p:'Qual é a ordem de prioridade quando a tesouraria não chega para tudo?',o:['Pagar primeiro o imposto próprio','Entregar primeiro o que foi retido a terceiros','Regularizar primeiro as declarações','É indiferente'],r:1,e:'Reter dinheiro de terceiros e não o entregar é a infracção mais grave, com responsabilidade acrescida dos gerentes e possível procedimento criminal. Vem sempre primeiro.'},
{n:3,p:'Qual é a taxa da Contribuição Especial sobre Operações Cambiais para pessoas colectivas?',o:['2,5%','5%','10%','15%'],r:2,e:'São 10% para pessoas colectivas e 2,5% para pessoas singulares, incidindo sobre o montante em moeda nacional objecto da transferência.'},
{n:3,p:'Que transferências estão excluídas do âmbito da CEOC?',o:['Todas as transferências para a União Europeia','Despesas de saúde e educação pagas directamente às instituições, dividendos e devolução de capitais mutuados','Apenas as inferiores a 1.000.000 Kz','Nenhuma'],r:1,e:'A exclusão abrange as despesas de saúde e educação transferidas directamente para as contas das instituições, bem como os dividendos e a devolução de capitais mutuados, incluindo os respectivos juros.'},
{n:3,p:'Numa empresa que factura maioritariamente ao Estado, o que tende a acontecer ao IVA?',o:['Paga sempre mais IVA do que a média','Acumula crédito estrutural, porque deduz nas compras mas não recebe nas vendas','Fica isenta de IVA','Passa ao regime simplificado'],r:1,e:'O Estado cativa 100% do IVA das facturas dos seus fornecedores. A empresa continua a deduzir integralmente o imposto suportado nas compras, o que gera posição credora permanente — um activo sem liquidez imediata.'},
{n:4,p:'Contrato de 60.000.000 Kz com retenção de 15%. Sobre que valor incide a CEOC?',o:['60.000.000','51.000.000','69.000.000','9.000.000'],r:1,e:'A contribuição incide sobre o montante efectivamente transferido, já líquido de retenção: 51.000.000 Kz. À taxa de 10%, são 5.100.000 Kz.'},
{n:4,p:'Numa licença de software adquirida ao estrangeiro, porque é decisiva a qualificação do pagamento?',o:['Só afecta a contabilidade','Determina a taxa de retenção, o tratamento em IVA e a análise de sujeição à CEOC','Determina apenas o câmbio aplicável','Não tem relevância fiscal'],r:1,e:'Numa licença típica o titular conserva a propriedade intelectual e o utilizador adquire apenas um direito limitado de uso, o que aproxima o pagamento da lógica dos royalties e não da prestação de serviços. A qualificação faz-se lendo o contrato, não a factura.'},
{n:4,p:'Após a cessação de actividade, durante quanto tempo subsiste o direito de a administração liquidar?',o:['Até à data da cessação','5 anos, ou 10 em caso de crime tributário','1 ano','Indefinidamente'],r:1,e:'A cessação não apaga o passado. Aplica-se o prazo geral de caducidade de 5 anos, pelo que a contabilidade e os documentos de suporte devem ser conservados durante todo esse período.'},
{n:4,p:'Que consequência tem uma situação tributária não regularizada na actividade corrente?',o:['Nenhuma até haver execução','Impede o desalfandegamento de mercadorias e condiciona a contratação com o Estado','Apenas afecta o acesso ao crédito bancário','Suspende automaticamente o NIF'],r:1,e:'Mantém-se a proibição de o contribuinte em situação irregular proceder ao desalfandegamento das suas mercadorias, além de condicionar a contratação pública e o acesso a benefícios.'},
{n:4,p:'Na tributação da actividade mineira, sobre o que incide o imposto sobre os recursos?',o:['Sobre o lucro da exploração','Sobre o valor dos minerais extraídos','Sobre o capital social','Sobre a área concessionada'],r:1,e:'A base é o valor do mineral extraído, não o lucro. Uma exploração pode ter prejuízo e continuar a dever imposto sobre os recursos, o que altera a análise de viabilidade do projecto.'}
];

let qNivel=0,qLista=[],qIdx=0,qAcertos=0,qResp=false;
const NIVEIS_Q=['Todos os níveis','Nível 1 — base','Nível 2 — intermédio','Nível 3 — avançado','Nível 4 — técnico'];
document.getElementById('qfiltros').innerHTML=NIVEIS_Q.map((n,i)=>`<button data-n="${i}" aria-current="${i===0}">${n}</button>`).join('');
document.querySelectorAll('#qfiltros button').forEach(b=>b.onclick=()=>{
  qNivel=+b.dataset.n;
  document.querySelectorAll('#qfiltros button').forEach(x=>x.setAttribute('aria-current',+x.dataset.n===qNivel));
  iniciarQuiz();
});
function iniciarQuiz(){
  qLista=(qNivel===0?QUIZ.slice():QUIZ.filter(q=>q.n===qNivel)).sort(()=>Math.random()-.5);
  qIdx=0;qAcertos=0;pintarQuiz();
}
function pintarQuiz(){
  const box=document.getElementById('quizbox');
  if(qIdx>=qLista.length){
    const pct=Math.round(qAcertos/qLista.length*100);
    if(pct>=80)ganhar('b5');
    box.innerHTML=`<div class="placar">
      <div class="eyebrow">Resultado</div>
      <div class="n" style="color:${pct>=80?'var(--kwanza)':pct>=50?'var(--ocre)':'var(--selo)'}">${pct}%</div>
      <p style="margin-top:12px">${qAcertos} de ${qLista.length} respostas certas.</p>
      <p style="color:var(--cinza);max-width:44ch;margin:0 auto 20px">${pct>=80?'Domínio sólido. Passa ao nível seguinte ou volta às trilhas para aprofundar os módulos avançados.':pct>=50?'Boa base. Revê os módulos das trilhas ligados aos temas que falhaste e repete.':'Vale a pena começar pelas trilhas antes de repetir — os módulos cobrem tudo o que aparece aqui.'}</p>
      <button class="btn" onclick="iniciarQuiz()">Repetir</button>
    </div>`;
    return;
  }
  const q=qLista[qIdx];qResp=false;
  box.innerHTML=`
   <div class="qprog"><span>Pergunta ${qIdx+1} de ${qLista.length}</span><span>Nível ${q.n} · ${qAcertos} certas</span></div>
   <div class="q">${q.p}</div>
   <div class="ops" id="qops">${q.o.map((o,i)=>`<button onclick="respQuiz(${i})">${o}</button>`).join('')}</div>
   <div class="exp" id="qexp">${q.e}</div>
   <div class="qnav"><span class="mono" style="font-size:11px;color:var(--cinza)">Cada acerto vale 10 XP</span><button class="btn" id="qnext" style="display:none" onclick="qIdx++;pintarQuiz()">Seguinte</button></div>`;
}
window.respQuiz=i=>{
  if(qResp)return;qResp=true;
  const q=qLista[qIdx],btns=document.querySelectorAll('#qops button');
  btns.forEach((b,k)=>{b.disabled=true;if(k===q.r)b.classList.add('certo');});
  if(i!==q.r)btns[i].classList.add('errado');else{qAcertos++;addXP(10);}
  document.getElementById('qexp').classList.add('on');
  document.getElementById('qnext').style.display='block';
};
window.iniciarQuiz=iniciarQuiz;
iniciarQuiz();

/* ==================== GLOSSÁRIO ==================== */
const GLOS=[
['AGT','Administração Geral Tributária. Entidade que administra os impostos internos e as alfândegas, emite o NIF, recebe declarações, fiscaliza e cobra.'],
['Autoliquidação','Apuramento do imposto pelo próprio contribuinte, sem intervenção prévia da administração. É a regra no IVA e no Imposto Industrial.'],
['Base tributável','Valor sobre o qual se aplica a taxa do imposto. Também chamada matéria colectável.'],
['Benefício fiscal','Medida excepcional que reduz ou elimina imposto para incentivar determinado comportamento, sector ou região. Depende em regra de registo e aprovação prévia.'],
['Cativação','Mecanismo pelo qual o adquirente retém parte ou a totalidade do IVA da factura e o entrega directamente ao Estado. O Estado cativa 100%; banca, seguros e telecomunicações cativam 50%.'],
['Coima','Sanção pecuniária aplicada por infracção tributária, distinta do imposto em falta e dos juros.'],
['Crédito de imposto','Situação em que o IVA suportado excede o liquidado. Reporta-se para períodos seguintes ou é objecto de pedido de reembolso.'],
['Dedução','Direito de subtrair ao imposto liquidado o imposto suportado nas aquisições afectas à actividade tributada.'],
['Direitos aduaneiros','Encargos devidos pela importação de mercadorias, calculados sobre o valor aduaneiro segundo a Pauta Aduaneira.'],
['Elisão fiscal','Utilização de meios artificiais, sem substância económica, para obter vantagem fiscal. Distingue-se da gestão fiscal legítima e pode ser desconsiderada pela administração.'],
['Estabelecimento estável','Instalação fixa através da qual uma entidade não residente exerce actividade em Angola, o que altera profundamente o seu enquadramento fiscal.'],
['Evasão fiscal','Ocultação de factos tributários ou falsificação de documentos para não pagar imposto. É infracção e pode constituir crime tributário.'],
['Facto gerador','Acontecimento previsto na lei que faz nascer a obrigação de imposto — por exemplo, a transmissão de um bem, no IVA.'],
['IAC','Imposto sobre a Aplicação de Capitais. Incide sobre rendimentos de capital: juros, dividendos, royalties.'],
['IEC','Imposto Especial de Consumo. Tributação adicional sobre bens como álcool, tabaco, veículos e produtos de luxo.'],
['Imposto Industrial','Imposto sobre os lucros de actividades comerciais e industriais. É o imposto sobre o rendimento das empresas.'],
['Imposto Predial','Imposto sobre imóveis, na detenção, no arrendamento e na transmissão. Substituiu o Imposto Predial Urbano e a Sisa.'],
['INSS','Instituto Nacional de Segurança Social, e por extensão a contribuição obrigatória de 3% do trabalhador e 8% da entidade empregadora.'],
['IRT','Imposto sobre os Rendimentos do Trabalho, dividido em Grupo A (trabalhadores dependentes), Grupo B (profissionais liberais, administradores e gerentes) e Grupo C (independentes).'],
['IVA','Imposto sobre o Valor Acrescentado. Imposto indirecto sobre o consumo, com taxa geral de 14%.'],
['IVM','Imposto sobre Veículos Motorizados, devido anualmente pela propriedade de veículos e, desde o OGE 2026, também de embarcações.'],
['Juros compensatórios','Juros devidos quando o retardamento da liquidação é imputável ao contribuinte.'],
['Liquidação','Operação de apuramento do montante de imposto a pagar, pela aplicação da taxa à matéria colectável.'],
['Lucro tributável','Resultado contabilístico corrigido pelos acréscimos e deduções fiscais. É a base do Imposto Industrial.'],
['Matéria colectável','Valor final sobre o qual incide a taxa, depois de aplicadas deduções e abatimentos.'],
['NIF','Número de Identificação Fiscal. Identifica o contribuinte perante a administração tributária em todos os actos.'],
['OGE','Orçamento Geral do Estado. Lei anual que fixa receitas e despesas públicas e onde entram, em regra, as alterações fiscais do ano.'],
['Parcela fixa','Montante determinado por escalão na tabela do IRT, que já incorpora o imposto dos escalões anteriores.'],
['Preços de transferência','Preços praticados entre entidades relacionadas, que devem obedecer ao princípio de plena concorrência e ser documentados.'],
['Pro rata','Percentagem de dedução do IVA aplicável a sujeitos passivos com actividades mistas, tributadas e isentas.'],
['Regime de caixa','Opção pela qual o IVA se torna exigível no recebimento e não na emissão da factura, sujeita a condições e limites de volume de negócios.'],
['Regime de exclusão','Enquadramento de IVA dos sujeitos passivos com volume de negócios abaixo de 25 milhões de Kz: não liquidam nem deduzem imposto.'],
['Regime simplificado','No IVA, enquadramento entre 25 e 350 milhões de Kz, com pagamento de 7% sobre recebimentos. No Imposto Industrial, regime de obrigações declarativas aligeiradas.'],
['Retenção na fonte','Cobrança do imposto no momento do pagamento, feita por quem paga e entregue por este ao Estado.'],
['Substituto tributário','Quem, por imposição da lei, retém e entrega imposto devido por outra pessoa — a entidade empregadora, no IRT do Grupo A.'],
['Sujeito passivo','Pessoa singular ou colectiva sobre quem recai a obrigação tributária, seja de pagar, seja de reter e entregar.'],
['Taxa efectiva','Relação entre o imposto realmente pago e o rendimento ou valor total, por oposição à taxa marginal do escalão.'],
['Valor aduaneiro','Base de cálculo dos direitos de importação: preço da mercadoria acrescido de transporte e seguro até à fronteira.'],
['Audição prévia','Direito de o contribuinte pronunciar-se antes da decisão, com prazo de 30 dias, mediante notificação acompanhada do projecto de decisão ou do relatório de inspecção.'],
['Caducidade','Extinção do direito de a administração liquidar o tributo pelo decurso do prazo. O prazo geral é de 5 anos, alargado para 10 quando o retardamento resulte de crime tributário.'],
['Diferença permanente','Correcção fiscal que nunca reverte em exercícios futuros, como multas ou despesas não documentadas. Não gera imposto diferido.'],
['Diferença temporária','Correcção fiscal que reverte em exercícios futuros, como provisões não aceites ou amortizações acima dos limites. Origina activos ou passivos por impostos diferidos.'],
['Estabelecimento estável','Instalação fixa através da qual uma entidade não residente exerce actividade em Angola. A sua existência transforma o enquadramento fiscal de retenção na fonte em tributação plena.'],
['Execução fiscal','Processo de cobrança coerciva da dívida tributária. O executado pode prestar garantia idónea em 15 dias para suspender a execução.'],
['Gross-up','Cálculo do valor bruto a partir de um valor líquido acordado, quando a empresa assume o encargo da retenção. Bruto = líquido ÷ (1 − taxa).'],
['Impugnação judicial','Meio de discutir a legalidade do acto tributário no Tribunal Fiscal e Aduaneiro. Não depende de prévia reclamação ou recurso hierárquico.'],
['Juros compensatórios','Juros devidos quando, por facto imputável ao contribuinte, é retardada a liquidação ou a entrega de imposto retido. Reduzem-se em 30% no pagamento espontâneo dentro de 15 dias.'],
['Juros indemnizatórios','Juros devidos ao contribuinte quando se apure erro imputável aos serviços de que tenha resultado pagamento superior ao devido. Devem ser requeridos no próprio meio de defesa.'],
['Juros de mora','Juros devidos pelo atraso no pagamento, contados a partir do dia seguinte ao termo do prazo, por cada mês ou fracção, até ao limite de 5 anos, sem juros sobre juros.'],
['Métodos indirectos','Determinação da matéria colectável por estimativa, com base em indicadores, quando a contabilidade não é fiável ou há recusa de colaboração. Inverte o ónus da prova.'],
['Norma antiabuso','Regra que permite desconsiderar actos ou negócios praticados com abuso de formas jurídicas para obter vantagem fiscal, tributando segundo a substância económica.'],
['Oposição à execução','Meio de defesa dentro da execução fiscal que discute a exigibilidade da dívida — pagamento, prescrição, ilegitimidade — e não a legalidade do acto.'],
['Ordem de serviço','Documento que inicia a inspecção tributária e delimita os tributos e exercícios abrangidos. A inspecção não pode extravasar esse âmbito.'],
['Plena concorrência','Princípio segundo o qual operações entre entidades relacionadas devem ser praticadas ao preço que partes independentes acordariam em condições comparáveis.'],
['Reclamação administrativa','Meio de defesa apresentado no prazo de 30 dias contados da notificação da liquidação. A omissão de resposta releva ao fim de 45 dias.'],
['Recurso hierárquico','Recurso da decisão final do procedimento, dirigido ao órgão máximo da administração tributária.'],
['SAF-T (AO)','Ficheiro normalizado de exportação de dados de facturação e contabilidade, comunicado à AGT a partir de software certificado.'],
['Subcapitalização','Financiamento desproporcionado por dívida de accionistas em substituição de capital próprio, com risco de requalificação dos juros como distribuição de lucros.'],
['Tributação autónoma','Tributação de determinadas despesas independentemente da existência de lucro, aplicada a encargos com regras próprias de aceitação.'],
['CEOC','Contribuição Especial sobre Operações Cambiais. Incide sobre transferências para o exterior no âmbito de contratos de serviços, assistência técnica, consultoria e gestão, operações de capitais e transferências unilaterais, à taxa de 10% para pessoas colectivas e 2,5% para singulares.'],
['Cativação','Retenção total ou parcial do IVA pelo adquirente, que o entrega directamente ao Estado. O Estado cativa 100%; a banca, as seguradoras e as operadoras de telecomunicações cativam 50%.'],
['Cessação de actividade','Acto declarativo que interrompe a obrigação declarativa periódica. Sem ele, a obrigação de declarar subsiste ainda que não haja actividade.'],
['Declaração Modelo 1','Declaração anual de rendimentos do Imposto Industrial no Regime Geral, entregue até 31 de Maio.'],
['Declaração Modelo 2','Declaração anual de rendimentos do Imposto Industrial no Regime Simplificado, entregue até ao último dia útil de Abril.'],
['Exigibilidade','Momento a partir do qual o imposto pode ser exigido pela administração, distinto do momento em que nasce a obrigação.'],
['Facto gerador','Acontecimento previsto na lei que faz nascer a obrigação tributária. No IVA, a transmissão do bem ou a prestação do serviço.'],
['Pagamento provisório','Autoliquidação de 2% sobre o volume total das vendas do primeiro semestre, entregue até ao último dia útil de Agosto e deduzida ao imposto final.'],
['Regime de caixa','Opção pela qual o IVA se torna exigível no recebimento, disponível a sujeitos passivos do regime geral com volume de negócios ou importações até 2.000.000.000 Kz que não realizem operações isentas.'],
['Situação tributária não regularizada','Estado do contribuinte em incumprimento de qualquer obrigação tributária. Impede o desalfandegamento de mercadorias e condiciona a contratação com o Estado.'],
['Substituição tributária','Mecanismo pelo qual a lei obriga um terceiro a reter e entregar imposto devido por outrem. Quem devia reter responde pelo imposto ainda que não o tenha retido.'],
['Taxa de superfície','Encargo anual por quilómetro quadrado de área concessionada, próprio do sector petrolífero.'],
['Verba','Cada uma das entradas da tabela anexa ao Código do Imposto de Selo, que define a incidência e a taxa aplicável a um acto, contrato ou documento.']
];
function pintarGlos(f=''){
  const q=f.toLowerCase();
  const l=GLOS.filter(([t,d])=>t.toLowerCase().includes(q)||d.toLowerCase().includes(q));
  document.getElementById('glossario').innerHTML=l.length
   ? l.map(([t,d])=>`<div class="termo"><b>${t}</b><p>${d}</p></div>`).join('')
   : `<p style="color:var(--cinza)">Nenhum termo corresponde a essa procura. Tenta uma palavra mais curta, como "IVA" ou "retenção".</p>`;
}
document.getElementById('busca').addEventListener('input',e=>pintarGlos(e.target.value));
pintarGlos();

/* ==================== PROFUNDIDADE ==================== */
const HINTS={1:'Linguagem simples, sem matrizes nem casos práticos.',2:'Inclui casos práticos, referência e simuladores de gestão.',3:'Tudo visível: contabilização, contencioso e apuramentos completos.'};
let modo=2;
function setModo(m){
  modo=m;document.body.dataset.modo=m;
  document.getElementById('modoHint').textContent=HINTS[m];
  document.querySelectorAll('#segModo button').forEach(b=>b.setAttribute('aria-current',+b.dataset.m===m));
  const activa=document.querySelector('.painel.on');
  if(activa){
    const bt=document.querySelector(`#nav button[data-aba="${activa.id.slice(2)}"]`);
    if(bt&&+bt.dataset.min>m)ir('inicio');
  }
  try{Guardar.escrever('tributa:modo',String(m));}catch(e){}
}
document.querySelectorAll('#segModo button').forEach(b=>b.onclick=()=>setModo(+b.dataset.m));
setModo(2);

/* ==================== EXTRAS DAS FICHAS ==================== */
const EXTRA={
 IVA:{
  ac:['Declaração periódica mensal, submetida por via electrónica','Emissão de facturas por software certificado pela AGT, com comunicação dos documentos','Ficheiro normalizado de exportação de dados (SAF-T AO)','Mapa de fornecedores e de clientes anexo à declaração periódica','Registo e conservação dos documentos de suporte pelo prazo legal'],
  cb:'<span class="d">D</span> Clientes <span class="v">11.400.000</span><br><span class="c">C</span> Vendas e prestações de serviços <span class="v">10.000.000</span><br><span class="c">C</span> Estado — IVA liquidado <span class="v">1.400.000</span><br><br><span class="d">D</span> Compras / FSE <span class="v">6.000.000</span><br><span class="d">D</span> Estado — IVA dedutível <span class="v">840.000</span><br><span class="c">C</span> Fornecedores <span class="v">6.840.000</span><br><br><span class="d">D</span> Estado — IVA liquidado <span class="v">1.400.000</span><br><span class="c">C</span> Estado — IVA dedutível <span class="v">840.000</span><br><span class="c">C</span> Estado — IVA a pagar <span class="v">560.000</span>',
  tc:'Nas facturas a entidades cativadoras, o IVA cativo é registado em subconta própria a débito, contra a conta de clientes, ficando o crédito de IVA liquidado pelo valor integral. O efeito é de tesouraria e não de resultado, mas altera profundamente o mapa de recebimentos de quem factura ao Estado. Em actividade mista, a dedução faz-se por pro rata ou por afectação real; a afectação real é em regra mais vantajosa e mais fácil de sustentar em inspecção, desde que a chave de imputação esteja documentada.'
 },
 II:{
  ac:['Declaração Modelo 1 (Regime Geral) ou Modelo 2 (Regime Simplificado), por via electrónica','Demonstrações financeiras e anexos do exercício','Mapas de amortizações e reintegrações','Mapa de provisões e de imparidades','Dossier fiscal com o apuramento do lucro tributável referenciado a documentos'],
  cb:'<span class="d">D</span> Imposto sobre o rendimento do exercício <span class="v">22.575.000</span><br><span class="c">C</span> Estado — Imposto Industrial a pagar <span class="v">22.575.000</span><br><br><span class="d">D</span> Estado — pagamento provisório <span class="v">4.000.000</span><br><span class="c">C</span> Depósitos à ordem <span class="v">4.000.000</span><br><br><span class="d">D</span> Estado — Imposto Industrial a pagar <span class="v">22.575.000</span><br><span class="c">C</span> Estado — pagamento provisório <span class="v">4.000.000</span><br><span class="c">C</span> Estado — retenções sofridas <span class="v">3.500.000</span><br><span class="c">C</span> Depósitos à ordem <span class="v">15.075.000</span>',
  tc:'O apuramento deve distinguir diferenças permanentes de temporárias. As permanentes — multas, despesas não documentadas, donativos fora do mecenato — nunca revertem e não geram imposto diferido. As temporárias — provisões não aceites, excessos de amortização — revertem em exercícios futuros. Os prejuízos fiscais são dedutíveis nos exercícios seguintes, nos termos e prazos do Código, e o seu controlo por ano de origem deve constar do dossier fiscal.'
 },
 IRT:{
  ac:['Retenção mensal e entrega pelo empregador','Processamento salarial documentado e conservado','Comunicação dos rendimentos pagos e do imposto retido, nos termos do Código','Declaração anual de rendimentos pelos contribuintes dos Grupos B e C'],
  cb:'<span class="d">D</span> Custos com o pessoal — remunerações <span class="v">915.000</span><br><span class="d">D</span> Custos com o pessoal — encargos sobre remunerações <span class="v">73.200</span><br><span class="c">C</span> Estado — IRT retido <span class="v">153.760</span><br><span class="c">C</span> Segurança Social (3% + 8%) <span class="v">100.650</span><br><span class="c">C</span> Pessoal — remunerações a pagar <span class="v">733.790</span>',
  tc:'A matéria colectável do Grupo A corresponde à remuneração global deduzida da contribuição obrigatória para a Segurança Social e das componentes não sujeitas. Os subsídios de transporte e de alimentação estão excluídos até 30.000 Kz cada; o excedente é tributável. Uma prática de risco frequente é fraccionar a remuneração em rubricas não sujeitas para reduzir a matéria colectável — se as rubricas não têm natureza real, a requalificação em inspecção é directa, com imposto, juros e multa.'
 },
 IAC:{
  ac:['Retenção e entrega pela entidade pagadora','Declaração dos rendimentos pagos ou colocados à disposição','Registo da deliberação de distribuição de lucros, quando aplicável'],
  cb:'<span class="d">D</span> Resultados transitados / Lucros a distribuir <span class="v">10.000.000</span><br><span class="c">C</span> Estado — IAC retido (10%) <span class="v">1.000.000</span><br><span class="c">C</span> Accionistas / Sócios <span class="v">9.000.000</span>',
  tc:'A fronteira entre remuneração de sócio-gerente, juros de suprimentos e distribuição de lucros é uma das mais fiscalizadas. Cada uma tem taxa e enquadramento distintos, e a requalificação faz-se pela substância. Adiantamentos por conta de lucros e levantamentos sem título contratual tendem a ser tratados como distribuição, com IAC a 10% e sem dedutibilidade do lado da sociedade.'
 },
 IP:{
  ac:['Liquidação anual pelo sujeito passivo na detenção','Retenção pelo inquilino com contabilidade organizada, no arrendamento','Comprovativo de pagamento como condição da escritura, na transmissão','Comunicação de contratos de arrendamento nos termos aplicáveis'],
  cb:'<span class="d">D</span> Fornecimentos e serviços externos — rendas <span class="v">2.500.000</span><br><span class="c">C</span> Estado — Imposto Predial retido <span class="v">375.000</span><br><span class="c">C</span> Fornecedores / Senhorio <span class="v">2.125.000</span>',
  tc:'Quando o contrato fixa a renda como valor líquido a receber pelo senhorio, o imposto passa a ser encargo do arrendatário e há que fazer gross-up: renda bruta = renda líquida ÷ 0,85. Convém que o contrato seja explícito sobre quem suporta o imposto, porque a responsabilidade pela entrega é sempre do retentor.'
 },
 RF:{
  ac:['Entrega mensal do imposto retido','Emissão de declaração de retenção ao beneficiário','Controlo por natureza de rendimento e por beneficiário, para reconciliação'],
  cb:'<span class="d">D</span> Fornecimentos e serviços externos <span class="v">5.000.000</span><br><span class="c">C</span> Estado — retenções na fonte (6,5%) <span class="v">325.000</span><br><span class="c">C</span> Fornecedores <span class="v">4.675.000</span>',
  tc:'A retenção incide sobre o valor do serviço sem IVA. Em facturas mistas de bens e serviços, retém-se apenas sobre a componente de serviços, o que exige que a factura as separe. Quando o contrato garante valor líquido ao prestador, aplica-se gross-up e o encargo assumido deve ser avaliado quanto à sua aceitação como custo fiscal.'
 }
};


/* ==================== INCIDÊNCIA, ISENÇÕES E ERROS ==================== */
const DEEP={
 IVA:{
  fg:'O imposto é devido e torna-se exigível na transmissão do bem ou na prestação do serviço, independentemente do recebimento. Na importação, no momento do desalfandegamento. Emitida factura, a exigibilidade reporta-se à data da sua emissão. A excepção é o regime de caixa, aplicável por opção a sujeitos passivos do regime geral com volume de negócios ou importações até 2.000.000.000 Kz que não realizem operações isentas, e em que o imposto se torna exigível no recebimento.',
  is:['Exportações e operações assimiladas, com direito a dedução do imposto suportado','Transmissões de bens e prestações de serviços expressamente isentas no Código, algumas sem direito a dedução','Transacções efectuadas através de plataformas de pagamento e transferências instantâneas móveis autorizadas pelo BNA','Operações abrangidas por benefícios ao investimento com isenção aprovada','Projectos criados pelo Titular do Poder Executivo, com parecer prévio do Ministério das Finanças'],
  er:['Registar a factura ao Estado pelo valor líquido recebido em vez de reconhecer o IVA liquidado integral e o IVA cativo em subconta própria','Escrever apenas "isento" na factura sem indicar a norma que fundamenta a isenção','Deduzir IVA de despesas excluídas do direito à dedução, como viaturas de turismo, representação, alojamento e restauração','Não aplicar pro rata ou afectação real em actividade mista','Gastar o IVA cobrado em tesouraria corrente e não ter fundos no dia do apuramento']
 },
 II:{
  fg:'O imposto incide sobre os lucros do exercício e é devido no final do período de tributação, que coincide em regra com o ano civil. Há, contudo, exigibilidades intercalares: o pagamento provisório de 2% sobre as vendas do primeiro semestre e as retenções na fonte de 6,5% que os clientes efectuam ao longo do ano.',
  is:['Rendimentos abrangidos por benefícios ao investimento privado aprovados, com redução de taxa ou isenção temporária por zona e sector','Entidades sem fins lucrativos, nas condições previstas no Código','Rendimentos sujeitos a regimes especiais de tributação, que ficam fora do regime geral'],
  er:['Aceitar custos sem documento válido em nome da empresa, que são acrescidos ao lucro tributável','Amortizar acima das taxas máximas legais sem fazer a correcção fiscal','Esquecer de acrescer o próprio Imposto Industrial contabilizado como custo','Não controlar os prejuízos fiscais por ano de origem e perder o direito à dedução','Tratar despesas pessoais de sócios como encargos da actividade']
 },
 IRT:{
  fg:'No Grupo A, o imposto é devido no momento do pagamento ou colocação à disposição da remuneração, com retenção pelo empregador. Nos Grupos B e C, na percepção do rendimento, com retenção na fonte quando o pagador tenha contabilidade organizada.',
  is:['Rendimentos mensais até 150.000 Kz no Grupo A','Agentes de missões diplomáticas e consulares estrangeiras, em regime de reciprocidade','Pessoal estrangeiro ao serviço de organizações internacionais e de organizações não governamentais reconhecidas','Pessoas com deficiência e mutilados de guerra com grau de invalidez igual ou superior a 50%','Antigos combatentes e veteranos da pátria, registados junto do ministério de tutela','Subsídios de transporte e de alimentação, até 30.000 Kz cada'],
  er:['Calcular o imposto sobre o salário bruto sem deduzir os 3% de Segurança Social','Tratar a totalidade dos subsídios como isenta, ignorando o limite de 30.000 Kz por rubrica','Criar rubricas remuneratórias artificiais para reduzir a matéria colectável, o que gera requalificação','Assumir o imposto do trabalhador na esfera da empresa, o que a lei não permite','Reter e não entregar, que é a infracção mais grave desta lista']
 },
 IAC:{
  fg:'A obrigação nasce com o pagamento, o vencimento ou a colocação à disposição do rendimento, conforme a secção aplicável. Nos dividendos, a deliberação de distribuição é o momento relevante para efeitos de controlo documental.',
  is:['Juros de instrumentos destinados a fomentar a poupança, até 500.000 Kz, com aprovação prévia do Ministério das Finanças','Juros de contas poupança-habitação destinadas à aquisição de habitação própria e permanente','Rendimentos abrangidos por benefícios fiscais aprovados'],
  er:['Não reter sobre adiantamentos por conta de lucros, que a administração tende a tratar como distribuição','Aplicar a taxa da Secção B a juros, que pertencem à Secção A e têm taxa superior','Continuar a aplicar a antiga taxa de 5%, eliminada pelo OGE 2026','Remunerar suprimentos acima da taxa de referência sem corrigir o excesso em Imposto Industrial']
 },
 IP:{
  fg:'Na detenção, o imposto reporta-se ao ano civil e é liquidado até 31 de Dezembro do ano a que respeita. No arrendamento, é devido com o pagamento da renda. Na transmissão, antes da celebração da escritura.',
  is:['Prédios do Estado e de entidades públicas, nos termos do Código','Imóveis abrangidos por benefícios ao investimento aprovados','Redução de 50% da taxa nas transmissões de imóveis para fins habitacionais de valor superior a 40.000.000 Kz e até 100.000.000 Kz'],
  er:['Esquecer que, no arrendamento a arrendatário com contabilidade organizada, a retenção é obrigatória','Aplicar 25% sobre a renda bruta em vez de sobre 60% dela','Ignorar o agravamento de 50% aplicável a prédios desocupados ou sem aproveitamento efectivo','Não obter comprovativo de pagamento antes da escritura, o que impede o acto']
 },
 IS:{
  fg:'A obrigação nasce com a prática do acto, a celebração do contrato, a emissão do documento ou o recebimento, conforme a verba aplicável da tabela anexa.',
  is:['Operações do mercado monetário interbancário, nos termos mantidos pelo OGE 2026','Aumento de capital realizado por sociedades comerciais legalmente constituídas, ao abrigo da verba 7.3 da tabela anexa','Actos e contratos abrangidos por benefícios ao investimento aprovados'],
  er:['Desconhecer a verba 23.3, que sujeita a 7% o recibo de quitação de operações isentas de IVA — a taxa era de 1% antes do OGE 2023 e continua a ser citada erradamente','Não liquidar selo em contratos de financiamento e garantias','Tratar a tabela anexa como acessória, quando é ela que define incidência e taxa']
 },
 IEC:{
  fg:'Na produção nacional, com a saída dos bens do estabelecimento produtor. Na importação, com o desalfandegamento. Em vendas judiciais ou administrativas, com a arrematação.',
  is:['Bens exportados, nos termos do Código','Bens abrangidos por isenções expressamente previstas na tabela anexa','Projectos com isenção aprovada pelo Titular do Poder Executivo'],
  er:['Calcular o IVA sem incluir o IEC na base tributável da importação','Assumir que o IEC é dedutível como o IVA, quando é custo definitivo','Somar linearmente as taxas em vez de aplicar a cascata correcta']
 },
 INSS:{
  fg:'A obrigação nasce com o processamento da remuneração e vence-se até ao dia 10 do mês seguinte.',
  is:['Situações de não sujeição previstas na legislação da protecção social','Regimes próprios aplicáveis a determinadas categorias de trabalhadores'],
  er:['Considerar apenas os 3% do trabalhador e esquecer os 8% de encargo da empresa no custo real','Não deduzir os 3% na matéria colectável do IRT','Atrasar a entrega, o que envolve responsabilidade acrescida dos gerentes e administradores']
 },
 IVM:{
  fg:'O imposto é anual e devido pela propriedade do veículo à data relevante fixada na regulamentação do ano.',
  is:['Veículos do Estado e de missões diplomáticas, nos termos aplicáveis','Veículos de pessoas com deficiência, nas condições previstas'],
  er:['Deixar o pagamento para depois, o que impede inspecção e transferência de propriedade','Ignorar as novas regras aplicáveis a embarcações introduzidas pelo OGE 2026']
 },
 DA:{
  fg:'Os direitos são devidos com a aceitação da declaração aduaneira e pagam-se no desalfandegamento, antes do levantamento da mercadoria.',
  is:['Mercadorias livres de impostos nos termos da Pauta','Mercadorias com benefícios fiscais aprovados','Mercadorias importadas pelo Estado','Regimes suspensivos e de aperfeiçoamento, nas condições previstas no Código Aduaneiro'],
  er:['Classificar mal a mercadoria na Pauta, o que gera correcção, agravamento e por vezes apreensão','Subavaliar o valor aduaneiro, esquecendo que ele inclui transporte e seguro até à fronteira','Não antecipar que uma situação tributária não regularizada impede o desalfandegamento']
 },
 RF:{
  fg:'A obrigação de retenção nasce com o pagamento ou colocação à disposição do rendimento, e a entrega vence-se até ao final do mês seguinte.',
  is:['Pagamentos a entidades expressamente dispensadas de retenção nos termos dos códigos aplicáveis','Situações em que a taxa é reduzida por convenção para evitar a dupla tributação, mediante certificado de residência obtido antes do pagamento'],
  er:['Reter sobre o valor com IVA incluído, quando a base é o valor do serviço sem imposto','Não separar bens de serviços em facturas mistas e reter sobre o total','Pagar primeiro e descobrir a obrigação depois, altura em que o valor já não é recuperável junto do prestador','Aceitar certificado de residência posterior ao pagamento como se produzisse efeito retroactivo']
 },
 CEOC:{
  fg:'A obrigação considera-se constituída no momento da realização da transferência, independentemente da data do contrato ou da factura.',
  is:['Transferências para despesas de saúde e de educação, pagas directamente às instituições','Transferências de dividendos e devolução de capitais mutuados, incluindo juros','O Estado e os seus órgãos, estabelecimentos e organismos, excepto empresas públicas','Sociedades diamantíferas e sociedades investidoras petrolíferas'],
  er:['Orçamentar um contrato internacional sem somar CEOC, retenção na fonte e IVA autoliquidado','Assumir que a qualificação do pagamento é indiferente, quando a natureza do contrato determina o enquadramento','Contar com a transferência numa data certa sem ter a contribuição provisionada, o que bloqueia a operação']
 },
 PET:{
  fg:'Conforme a figura tributária e o contrato aplicável, com obrigações declarativas e de pagamento próprias do sector.',
  is:['Nos termos da lei do sector e das condições contratuais de cada concessão'],
  er:['Aplicar os códigos gerais sem confirmar o contrato, que prevalece nas matérias que regula','Tratar como recuperável um custo que o contrato exclui, com impacto directo na partilha da produção']
 },
 MIN:{
  fg:'Com a extracção e apuramento do valor dos recursos minerais, nos termos do Código Mineiro e do título atribuído.',
  is:['Nos termos do Código Mineiro e dos benefícios eventualmente aprovados para o projecto'],
  er:['Modelar a viabilidade do projecto assumindo tributação apenas sobre o lucro, quando o imposto sobre os recursos incide sobre o valor extraído','Ignorar as contribuições para o desenvolvimento local associadas ao título']
 }
};

/* ==================== CASOS PRÁTICOS ==================== */
const CASOS=[
{t:'Processamento de uma folha de salários',n:'IRT · INSS · Grupo A',
 e:'Colaborador com salário base de 850.000 Kz, subsídio de transporte de 40.000 Kz e subsídio de alimentação de 25.000 Kz. Apurar INSS, IRT, líquido a receber e custo total para a empresa.',
 r:`<h5>Passo 1 — Remuneração e componentes excluídas</h5>
 <table class="mtabela"><tbody>
 <tr><td>Salário base</td><td class="n">850.000</td></tr>
 <tr><td>Subsídio de transporte — 30.000 excluídos, 10.000 tributáveis</td><td class="n">40.000</td></tr>
 <tr><td>Subsídio de alimentação — integralmente dentro do limite de 30.000</td><td class="n">25.000</td></tr>
 <tr><td><b>Remuneração bruta</b></td><td class="n"><b>915.000</b></td></tr>
 <tr><td>Rendimento sujeito a imposto (850.000 + 10.000)</td><td class="n">860.000</td></tr>
 </tbody></table>
 <h5>Passo 2 — Contribuição para a Segurança Social</h5>
 <p>Trabalhador: 3% × 915.000 = <b>27.450 Kz</b>. Empregador: 8% × 915.000 = <b>73.200 Kz</b>.</p>
 <h5>Passo 3 — Matéria colectável e IRT</h5>
 <p>Matéria colectável = 860.000 − 27.450 = <b>832.550 Kz</b>, que cai no 5.º escalão, de 500.001 a 1.000.000 Kz.</p>
 <p>IRT = 87.250 + (832.550 − 500.000) × 20% = 87.250 + 66.510 = <b>153.760 Kz</b>.</p>
 <h5>Passo 4 — Resultado</h5>
 <table class="mtabela"><tbody>
 <tr><td>Remuneração bruta</td><td class="n">915.000</td></tr>
 <tr><td>INSS do trabalhador</td><td class="n pos">− 27.450</td></tr>
 <tr><td>IRT retido</td><td class="n pos">− 153.760</td></tr>
 <tr><td><b>Líquido a receber</b></td><td class="n"><b>733.790</b></td></tr>
 <tr><td><b>Custo total para a empresa</b> (915.000 + 73.200)</td><td class="n"><b>988.200</b></td></tr>
 <tr><td>Taxa efectiva de imposto e contribuição sobre o bruto</td><td class="n">19,8%</td></tr>
 </tbody></table>
 <h5>Lançamento</h5>
 <div class="lanc"><span class="d">D</span> Custos com o pessoal — remunerações <span class="v">915.000</span><br><span class="d">D</span> Custos com o pessoal — encargos sobre remunerações <span class="v">73.200</span><br><span class="c">C</span> Estado — IRT retido <span class="v">153.760</span><br><span class="c">C</span> Segurança Social a pagar <span class="v">100.650</span><br><span class="c">C</span> Pessoal — remunerações a pagar <span class="v">733.790</span></div>
 <div class="alerta"><b>Atenção.</b> A empresa não pode assumir o IRT do trabalhador. Um contrato que prometa "líquido garantido" absorvendo o imposto na esfera da empresa não é admitido pela lei angolana.</div>`},

{t:'Apuramento mensal de IVA com cativação',n:'IVA · Regime Geral',
 e:'Empresa do regime geral, com vendas mensais de 60.000.000 Kz a clientes privados, 25.000.000 Kz ao Estado e 15.000.000 Kz a um banco comercial. Compras dedutíveis de 50.000.000 Kz. Apurar o IVA a entregar e o efeito de tesouraria.',
 r:`<h5>Passo 1 — IVA liquidado</h5>
 <table class="mtabela"><thead><tr><th>Cliente</th><th>Base</th><th>IVA 14%</th><th>Cativação</th><th>IVA recebido</th></tr></thead><tbody>
 <tr><td>Clientes privados</td><td class="n">60.000.000</td><td class="n">8.400.000</td><td>0%</td><td class="n">8.400.000</td></tr>
 <tr><td>Estado</td><td class="n">25.000.000</td><td class="n">3.500.000</td><td>100%</td><td class="n">0</td></tr>
 <tr><td>Banco comercial</td><td class="n">15.000.000</td><td class="n">2.100.000</td><td>50%</td><td class="n">1.050.000</td></tr>
 <tr><td><b>Total</b></td><td class="n"><b>100.000.000</b></td><td class="n"><b>14.000.000</b></td><td><b>4.550.000 cativos</b></td><td class="n"><b>9.450.000</b></td></tr>
 </tbody></table>
 <h5>Passo 2 — Apuramento</h5>
 <table class="mtabela"><tbody>
 <tr><td>IVA liquidado</td><td class="n">14.000.000</td></tr>
 <tr><td>IVA dedutível (50.000.000 × 14%)</td><td class="n neg">− 7.000.000</td></tr>
 <tr><td>Saldo do período</td><td class="n">7.000.000</td></tr>
 <tr><td>IVA cativo por terceiros, já entregue por eles</td><td class="n neg">− 4.550.000</td></tr>
 <tr><td><b>IVA a entregar pela empresa</b></td><td class="n"><b>2.450.000</b></td></tr>
 </tbody></table>
 <h5>Leitura de gestão</h5>
 <p>A empresa liquidou 14.000.000 Kz de IVA mas só recebeu 9.450.000 dos clientes. Como suportou 7.000.000 nas compras, o IVA líquido efectivamente recebido foi de 2.450.000 — exactamente o valor a entregar. O sistema fecha, mas apenas se o IVA cativo for correctamente identificado. Empresas que facturam sobretudo ao Estado tendem a acumular posição credora estrutural, porque continuam a deduzir integralmente o IVA das compras sem receber o das vendas.</p>
 <div class="alerta"><b>Erro frequente.</b> Registar a factura ao Estado pelo valor líquido recebido, em vez de reconhecer o IVA liquidado integral e o IVA cativo em subconta própria. O apuramento fica errado e a reconciliação com o volume de negócios deixa de bater.</div>`},

{t:'Apuramento do Imposto Industrial com correcções fiscais',n:'Imposto Industrial · Regime Geral',
 e:'Resultado líquido do exercício de 65.000.000 Kz, já deduzido de imposto estimado de 18.000.000 Kz. Correcções identificadas: despesas não documentadas 5.000.000; multas e coimas 1.200.000; excesso de amortizações 2.300.000; provisão não aceite 4.000.000; donativos fora do mecenato 800.000. Prejuízos fiscais reportáveis de 6.000.000. Vendas do 1.º semestre: 200.000.000. Retenções de 6,5% sofridas: 3.500.000.',
 r:`<h5>Passo 1 — Mapa de correcções</h5>
 <table class="mtabela"><tbody>
 <tr><td>Resultado líquido do exercício</td><td class="n">65.000.000</td></tr>
 <tr><td>Imposto Industrial contabilizado como custo</td><td class="n pos">+ 18.000.000</td></tr>
 <tr><td>Despesas não documentadas</td><td class="n pos">+ 5.000.000</td></tr>
 <tr><td>Multas, coimas e juros por infracções</td><td class="n pos">+ 1.200.000</td></tr>
 <tr><td>Excesso de amortizações face às taxas máximas</td><td class="n pos">+ 2.300.000</td></tr>
 <tr><td>Provisão não prevista na lei fiscal</td><td class="n pos">+ 4.000.000</td></tr>
 <tr><td>Donativos fora do regime do mecenato</td><td class="n pos">+ 800.000</td></tr>
 <tr><td>Prejuízos fiscais de exercícios anteriores</td><td class="n neg">− 6.000.000</td></tr>
 <tr><td><b>Lucro tributável</b></td><td class="n"><b>90.300.000</b></td></tr>
 </tbody></table>
 <h5>Passo 2 — Liquidação</h5>
 <table class="mtabela"><tbody>
 <tr><td>Imposto Industrial (25% × 90.300.000)</td><td class="n">22.575.000</td></tr>
 <tr><td>Pagamento provisório de Agosto (2% × 100.000.000)</td><td class="n neg">− 2.000.000</td></tr>
 <tr><td>Retenções de 6,5% sofridas</td><td class="n neg">− 3.500.000</td></tr>
 <tr><td><b>Saldo a pagar com a Modelo 1, até 31 de Maio</b></td><td class="n"><b>17.075.000</b></td></tr>
 </tbody></table>
 <h5>Custo das correcções</h5>
 <p>As despesas não documentadas, as multas e os donativos fora do mecenato somam 7.000.000 Kz de gastos reais que não são aceites. A 25%, custaram <b>1.750.000 Kz</b> de imposto adicional — dinheiro que saiu duas vezes. O excesso de amortização e a provisão são diferenças temporárias: revertem em exercícios futuros e geram activo por imposto diferido, quando reconhecido.</p>
 <div class="alerta"><b>Nota.</b> O pagamento provisório incide sobre o volume total das vendas do primeiro semestre — aqui 200.000.000 correspondem ao semestre, pelo que a base de 2% é esse valor. Confirmar sempre a base do período no Código antes de liquidar.</div>`},

{t:'Custo total de uma importação',n:'Direitos · IEC · IVA',
 e:'Importação com valor aduaneiro de 30.000.000 Kz. Direitos aduaneiros de 15%, Imposto Especial de Consumo de 10% e emolumentos de 2%. Apurar o desembolso na alfândega e o custo de aquisição para uma empresa do regime geral de IVA.',
 r:`<h5>Passo 1 — Cascata de tributação</h5>
 <table class="mtabela"><thead><tr><th>Componente</th><th>Base de cálculo</th><th>Valor</th></tr></thead><tbody>
 <tr><td>Valor aduaneiro (mercadoria, frete e seguro)</td><td>—</td><td class="n">30.000.000</td></tr>
 <tr><td>Direitos aduaneiros — 15%</td><td>Valor aduaneiro</td><td class="n">4.500.000</td></tr>
 <tr><td>Emolumentos e taxas — 2%</td><td>Valor aduaneiro</td><td class="n">600.000</td></tr>
 <tr><td>Imposto Especial de Consumo — 10%</td><td>Valor aduaneiro + direitos</td><td class="n">3.450.000</td></tr>
 <tr><td>Base tributável do IVA</td><td>Soma das linhas anteriores</td><td class="n">38.550.000</td></tr>
 <tr><td>IVA — 14%</td><td>Base tributável</td><td class="n">5.397.000</td></tr>
 <tr><td><b>Desembolso na alfândega</b></td><td>Direitos + emolumentos + IEC + IVA</td><td class="n"><b>13.947.000</b></td></tr>
 </tbody></table>
 <h5>Passo 2 — Custo de aquisição</h5>
 <p>Para um sujeito passivo do regime geral, o IVA de 5.397.000 é dedutível e não integra o custo. Já os direitos, os emolumentos e o IEC são custo definitivo. O custo de aquisição da mercadoria é de <b>38.550.000 Kz</b>, ou seja, <b>28,5% acima</b> do valor aduaneiro.</p>
 <p>Para um sujeito passivo do regime de exclusão, o IVA não é dedutível e o custo sobe para <b>43.947.000 Kz</b> — mais 46,5% do que o valor aduaneiro. É a diferença de enquadramento que decide a margem.</p>
 <div class="alerta"><b>Ordem importa.</b> O IEC incide sobre o valor já acrescido dos direitos, e o IVA incide sobre tudo. Somar as taxas linearmente — 15% + 10% + 14% = 39% — subestima o encargo real.</div>`},

{t:'Pagamento a fornecedor não residente com preço líquido garantido',n:'Retenção · Gross-up · IVA autoliquidado',
 e:'Contrato de assistência técnica com empresa estrangeira sem estabelecimento estável em Angola. O fornecedor exige receber 180.000.000 Kz líquidos de qualquer imposto. Apurar o custo real para a empresa angolana.',
 r:`<h5>Passo 1 — Gross-up da retenção</h5>
 <p>Retenção aplicável a serviços de não residente sem estabelecimento estável: <b>15%</b>.</p>
 <p>Valor bruto = 180.000.000 ÷ (1 − 0,15) = <b>211.764.706 Kz</b></p>
 <p>Retenção a entregar ao Estado = 211.764.706 × 15% = <b>31.764.706 Kz</b></p>
 <h5>Passo 2 — IVA na importação de serviços</h5>
 <p>O adquirente angolano autoliquida IVA sobre o valor da operação: 211.764.706 × 14% = <b>29.647.059 Kz</b>. Havendo direito integral à dedução, liquida e deduz em simultâneo, sem custo efectivo. Sem direito integral, a parte não dedutível torna-se custo.</p>
 <h5>Passo 3 — Comparação</h5>
 <table class="mtabela"><tbody>
 <tr><td>Valor orçamentado pela equipa de compras</td><td class="n">180.000.000</td></tr>
 <tr><td>Custo efectivo com preço líquido garantido</td><td class="n">211.764.706</td></tr>
 <tr><td><b>Desvio</b></td><td class="n pos"><b>+ 17,6%</b></td></tr>
 </tbody></table>
 <h5>O que fazer antes de assinar</h5>
 <p>Primeiro, negociar o preço como bruto — a retenção passa a sair do fornecedor. Segundo, verificar se existe convenção para evitar a dupla tributação aplicável ao Estado de residência do fornecedor e, se existir, obter o <b>certificado de residência fiscal antes do pagamento</b>: sem essa prova no momento devido, aplica-se a taxa interna. Terceiro, separar no contrato as componentes de naturezas distintas — licença, assistência técnica, formação — porque a qualificação determina a taxa.</p>
 <div class="alerta"><b>Risco adicional.</b> O imposto assumido pela empresa em lugar do fornecedor pode não ser aceite como custo fiscal em Imposto Industrial, agravando ainda mais o desvio.</div>`},

{t:'Arrendamento de armazém por uma empresa',n:'Imposto Predial · Retenção',
 e:'Empresa com contabilidade organizada arrenda um armazém a um proprietário pessoa singular por 2.500.000 Kz mensais. Apurar a retenção e o efeito de uma cláusula de renda líquida.',
 r:`<h5>Passo 1 — Imposto devido</h5>
 <table class="mtabela"><tbody>
 <tr><td>Renda anual</td><td class="n">30.000.000</td></tr>
 <tr><td>Dedução presumida de despesas — 40%</td><td class="n neg">− 12.000.000</td></tr>
 <tr><td>Matéria colectável — 60% da renda</td><td class="n">18.000.000</td></tr>
 <tr><td>Imposto Predial — 25%</td><td class="n">4.500.000</td></tr>
 <tr><td>Retenção mensal (15% da renda bruta)</td><td class="n">375.000</td></tr>
 <tr><td><b>Valor a pagar ao senhorio</b></td><td class="n"><b>2.125.000</b></td></tr>
 </tbody></table>
 <h5>Passo 2 — Se o contrato disser "renda líquida de impostos"</h5>
 <p>Renda bruta = 2.500.000 ÷ 0,85 = <b>2.941.176 Kz</b>. A retenção passa a 441.176 Kz e o custo mensal da empresa sobe 17,6%, num contrato que parecia ser de 2.500.000.</p>
 <h5>Lançamento</h5>
 <div class="lanc"><span class="d">D</span> Fornecimentos e serviços externos — rendas <span class="v">2.500.000</span><br><span class="c">C</span> Estado — Imposto Predial retido <span class="v">375.000</span><br><span class="c">C</span> Senhorio <span class="v">2.125.000</span></div>
 <div class="alerta"><b>Regra prática.</b> Em qualquer contrato, escrever de forma expressa se o valor é bruto ou líquido de impostos. A responsabilidade pela entrega é sempre de quem retém, mas quem suporta o encargo é matéria contratual — e o silêncio custa 17,6%.</div>`},

{t:'Retenções em falta detectadas em inspecção',n:'Contencioso · Juros · Multa',
 e:'Inspecção em 2026 detecta que, no exercício de 2024, a empresa pagou 40.000.000 Kz de serviços a prestadores residentes sem efectuar retenção na fonte. Avaliar a exposição e as opções.',
 r:`<h5>Passo 1 — Exposição</h5>
 <table class="mtabela"><tbody>
 <tr><td>Retenção que deveria ter sido feita (6,5% × 40.000.000)</td><td class="n">2.600.000</td></tr>
 <tr><td>Juros compensatórios e de mora, cerca de 24 meses</td><td class="n">a apurar à taxa em vigor</td></tr>
 <tr><td>Multa por falta de entrega do imposto</td><td class="n">nos termos do regime sancionatório</td></tr>
 </tbody></table>
 <p>O exercício de 2024 está dentro do prazo geral de caducidade de <b>5 anos</b>, pelo que a administração pode liquidar. Se houvesse indício de crime tributário, o prazo alargar-se-ia para 10 anos.</p>
 <h5>Passo 2 — Quem responde</h5>
 <p>A empresa é <b>substituto tributário</b>: responde pelo imposto que deveria ter retido, ainda que o prestador tenha declarado e pago o rendimento. O direito de regresso sobre o prestador existe em tese, mas é de execução difícil dois anos depois.</p>
 <h5>Passo 3 — Sequência de defesa</h5>
 <ol class="fluxo">
 <li><b>Audição prévia</b><span class="pz">30 dias</span><p>Verificar se algum dos pagamentos corresponde a bens e não a serviços, ou se houve retenção parcial não considerada. Juntar comprovativos. É a fase mais barata para reduzir a base.</p></li>
 <li><b>Regularização voluntária do remanescente</b><span class="pz">15 dias para redução de juros</span><p>Aceitar a parte indiscutível e pagar espontaneamente permite reduzir em 30% os juros compensatórios e demonstra colaboração.</p></li>
 <li><b>Reclamação administrativa</b><span class="pz">30 dias da notificação</span><p>Sobre a parte que se mantém contestada, depois de emitida a liquidação. Requerer desde logo juros indemnizatórios, se aplicável.</p></li>
 <li><b>Recurso hierárquico ou impugnação judicial</b><span class="pz">nos termos legais</span><p>A impugnação não depende de reclamação prévia. Se houver execução instaurada, prestar garantia idónea em 15 dias para a suspender.</p></li>
 </ol>
 <div class="alerta"><b>Prevenção.</b> Uma verificação mensal simples — cruzar todos os pagamentos a prestadores de serviços com as retenções declaradas — teria detectado isto no primeiro mês, com custo de 2.600.000 em vez de um múltiplo disso.</div>`},

{t:'Licença de software adquirida ao estrangeiro',n:'Qualificação · CEOC · IVA · Retenção',
 e:'Empresa angolana contrata a subscrição anual de uma plataforma de software a um fornecedor estrangeiro sem estabelecimento estável, por 60.000.000 Kz. Apurar o custo total e identificar a questão de qualificação.',
 r:`<h5>Passo 1 — A pergunta que vem antes do cálculo</h5>
 <p>Um pagamento por uso de software não remunera necessariamente um serviço. Numa subscrição típica, o titular conserva a propriedade intelectual e o utilizador adquire apenas um direito limitado, condicionado e não exclusivo de utilização. O objecto do negócio não é o software em si, mas a cessão de um direito patrimonial de uso sobre um bem imaterial protegido — o que aproxima o pagamento da lógica dos royalties e não da prestação de serviços.</p>
 <p>A qualificação não é académica: muda a taxa de retenção, muda o enquadramento em IVA e pode mudar a sujeição à CEOC. É por isso que o contrato deve ser lido antes da factura.</p>
 <h5>Passo 2 — Cenário de qualificação como serviço</h5>
 <table class="mtabela"><tbody>
 <tr><td>Valor do contrato</td><td class="n">60.000.000</td></tr>
 <tr><td>Retenção na fonte — não residente sem estabelecimento estável, 15%</td><td class="n">9.000.000</td></tr>
 <tr><td>IVA autoliquidado, 14% — dedutível havendo direito integral</td><td class="n">8.400.000</td></tr>
 <tr><td>CEOC sobre a transferência, pessoa colectiva, 10%</td><td class="n">5.100.000</td></tr>
 <tr><td><b>Custo efectivo com direito integral à dedução de IVA</b></td><td class="n"><b>65.100.000</b></td></tr>
 <tr><td><b>Custo efectivo sem direito integral à dedução</b></td><td class="n"><b>73.500.000</b></td></tr>
 </tbody></table>
 <p>A CEOC incide sobre o montante efectivamente transferido. Retido o imposto de 15%, transfere-se 51.000.000 Kz, sobre os quais incidem os 10% de contribuição.</p>
 <h5>Passo 3 — O que fazer</h5>
 <p>Obter o contrato e verificar se qualifica como cessão de direito de uso ou como prestação de serviços. Verificar a existência de convenção aplicável e obter certificado de residência <b>antes</b> do pagamento. Confirmar se a empresa tem direito integral à dedução do IVA autoliquidado, porque é isso que decide se a autoliquidação é neutra ou se acrescenta 8.400.000 Kz ao custo. E negociar o preço como bruto.</p>
 <div class="alerta"><b>O erro que se repete.</b> Orçamentar 60.000.000 e pagar 73.500.000. Entre um número e outro está apenas a leitura atempada de três documentos: o contrato, o certificado de residência e o mapa de dedução do IVA.</div>`},

{t:'Empresário em nome individual ou sociedade',n:'Comparação de formas jurídicas',
 e:'Um profissional prevê facturar 30.000.000 Kz por ano em serviços de consultoria e quer perceber a diferença de carga fiscal entre operar como empresário em nome individual e constituir uma sociedade.',
 r:`<h5>Cenário A — Trabalhador independente, Grupo C do IRT</h5>
 <p>Com facturação superior a 10.000.000 Kz e fora do sector primário, deixa de se aplicar a taxa fixa de 6,5% prevista para os pequenos operadores, passando o contribuinte a estar sujeito às regras gerais de determinação da matéria colectável do seu grupo. Os clientes com contabilidade organizada retêm na fonte no momento do pagamento, e essa retenção é considerada no apuramento anual.</p>
 <h5>Cenário B — Sociedade sujeita a Imposto Industrial</h5>
 <table class="mtabela"><tbody>
 <tr><td>Proveitos</td><td class="n">30.000.000</td></tr>
 <tr><td>Custos aceites — instalações, pessoal, equipamento, deslocações</td><td class="n neg">− 12.000.000</td></tr>
 <tr><td>Lucro tributável</td><td class="n">18.000.000</td></tr>
 <tr><td>Imposto Industrial, 25%</td><td class="n">4.500.000</td></tr>
 <tr><td>Lucro após imposto</td><td class="n">13.500.000</td></tr>
 <tr><td>IAC sobre distribuição de lucros, 10%</td><td class="n">1.350.000</td></tr>
 <tr><td><b>Carga total se distribuir tudo</b></td><td class="n"><b>5.850.000 — 32,5% do lucro tributável</b></td></tr>
 </tbody></table>
 <h5>O que decide na prática</h5>
 <p>Três factores pesam mais do que a comparação de taxas. Primeiro, a <b>dedutibilidade de custos</b>: a sociedade deduz custos reais da actividade, o que só compensa se esses custos existirem e estiverem documentados. Segundo, a <b>retenção de lucros</b>: o IAC só é devido quando há distribuição, pelo que reinvestir adia o segundo nível de tributação. Terceiro, a <b>responsabilidade e o acesso a mercado</b>: contratar com o Estado e com grandes empresas exige, em regra, estrutura societária.</p>
 <div class="alerta"><b>O que não muda.</b> Em qualquer das formas, quem paga os serviços com contabilidade organizada retém 6,5% no momento do pagamento. A diferença está no que acontece a seguir, não no momento do recebimento.</div>`},

{t:'Cessação de actividade',n:'Encerramento · Obrigações finais',
 e:'Uma sociedade decide encerrar a actividade a meio do exercício. Que obrigações fiscais subsistem e por quanto tempo.',
 r:`<h5>Passo 1 — A cessação não é automática</h5>
 <p>Deixar de facturar não faz cessar as obrigações. Enquanto não for apresentada a <b>declaração de cessação de actividade</b>, o contribuinte continua obrigado a declarar, e a falta de declaração gera multa mesmo com actividade nula. A cessação formal é o acto que interrompe a obrigação declarativa periódica.</p>
 <h5>Passo 2 — O que fica por fechar</h5>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Obrigação</th><th>Tratamento no encerramento</th></tr></thead><tbody>
 <tr><td>IVA do último período</td><td>Apuramento e entrega nos prazos normais; regularizações de imposto deduzido sobre bens do activo, nos termos do Código</td></tr>
 <tr><td>Imposto Industrial do período final</td><td>Declaração relativa ao período decorrido até à cessação</td></tr>
 <tr><td>IRT e retenções pendentes</td><td>Entrega de todo o imposto retido; é a dívida que envolve responsabilidade dos gerentes</td></tr>
 <tr><td>Crédito de IVA existente</td><td>Deixa de haver períodos futuros para reporte; a via passa a ser o pedido de reembolso, nas condições do Código</td></tr>
 <tr><td>Partilha do património</td><td>A atribuição de bens e resultados aos sócios tem enquadramento próprio e pode gerar IAC</td></tr>
 </tbody></table></div>
 <h5>Passo 3 — Quanto tempo depois ainda há exposição</h5>
 <p>A cessação não apaga o passado. A administração conserva o direito de liquidar durante o prazo geral de <b>caducidade de 5 anos</b>, alargado para 10 se houver crime tributário, e a dívida prescreve em 5 anos, com causas de suspensão. Os elementos de suporte — contabilidade, facturas, contratos, comprovativos de retenção — devem ser conservados durante todo esse período, e não destruídos com o encerramento das instalações.</p>
 <div class="alerta"><b>Sequência que evita problemas.</b> Regularizar retenções e IVA antes de cessar, apresentar a declaração de cessação, obter comprovativo de situação tributária, e só depois encerrar contas bancárias e arquivo operacional — mantendo o arquivo documental pelo prazo de caducidade.</div>`}
];
document.getElementById('casos').innerHTML=CASOS.map((c,i)=>`
 <div class="caso" id="c${i}">
  <button onclick="document.getElementById('c${i}').classList.toggle('aberto')">
   <div class="cnum">${String(i+1).padStart(2,'0')}</div>
   <div class="ctit"><b>${c.t}</b><span>${c.n}</span></div>
  </button>
  <div class="cbody">
   <div class="enunciado"><b>Enunciado</b>${c.e}</div>
   <div class="resolucao">${c.r}</div>
  </div>
 </div>`).join('');

/* ==================== REFERÊNCIA TÉCNICA ==================== */
const REF=[
{id:'ret',n:'Retenções',h:`
 <h3>Matriz de retenções na fonte</h3>
 <p>Quem paga é, na maioria dos casos, quem responde pela entrega. Esta é a tabela a consultar antes de processar qualquer pagamento.</p>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Natureza do pagamento</th><th>Taxa</th><th>Quem retém</th><th>Entrega</th></tr></thead><tbody>
 <tr><td>Salários — IRT Grupo A</td><td class="n">Tabela progressiva, 0% a 25%</td><td>Entidade empregadora</td><td>Até ao fim do mês seguinte</td></tr>
 <tr><td>Honorários de profissionais liberais, administradores e gerentes — IRT Grupo B</td><td class="n">6,5%</td><td>Entidade com contabilidade organizada</td><td>Até ao fim do mês seguinte</td></tr>
 <tr><td>Serviços prestados por entidade residente — Imposto Industrial</td><td class="n">6,5%</td><td>Entidade pagadora</td><td>Até ao fim do mês seguinte</td></tr>
 <tr><td>Serviços prestados por não residente sem estabelecimento estável</td><td class="n">15%</td><td>Entidade pagadora</td><td>Até ao fim do mês seguinte</td></tr>
 <tr><td>Dividendos e lucros distribuídos — IAC Secção B</td><td class="n">10%</td><td>Entidade pagadora</td><td>Até ao fim do mês seguinte</td></tr>
 <tr><td>Royalties — IAC Secção B</td><td class="n">10%</td><td>Entidade pagadora</td><td>Até ao fim do mês seguinte</td></tr>
 <tr><td>Juros de capitais mutuados e de mora — IAC Secção A</td><td class="n">15%</td><td>Entidade pagadora</td><td>Até ao fim do mês seguinte</td></tr>
 <tr><td>Rendas de imóveis — Imposto Predial</td><td class="n">25% sobre 60% = 15% efectivos</td><td>Arrendatário com contabilidade organizada</td><td>Nos termos do Código</td></tr>
 <tr><td>IVA cativo — facturas ao Estado e seus organismos</td><td class="n">100%</td><td>Adquirente</td><td>Pelo adquirente</td></tr>
 <tr><td>IVA cativo — BNA, bancos, seguradoras, resseguradoras e telecomunicações com título global unificado</td><td class="n">50%</td><td>Adquirente</td><td>Pelo adquirente</td></tr>
 <tr><td>Operações entre entidades cativadoras</td><td class="n">Não há cativação</td><td>—</td><td>Regime normal</td></tr>
 <tr><td>Adquirente obrigado a cativar que não cativa</td><td class="n">Reverte</td><td>Emitente da factura</td><td>A responsabilidade pela entrega passa para quem emitiu</td></tr>
 </tbody></table></div>
 <div class="alerta"><b>Três verificações antes de pagar.</b> A factura separa bens de serviços? O prestador é residente ou não residente? Existe certificado de residência válido, se houver convenção aplicável? A resposta às três define a taxa.</div>`},

{id:'corr',n:'Correcções fiscais',h:`
 <h3>Mapa de correcções ao resultado contabilístico</h3>
 <p>O ponto de partida é o resultado do exercício; o ponto de chegada é o lucro tributável. Entre um e outro está esta tabela.</p>
 <h3 style="font-size:18px">Acréscimos mais frequentes</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Correcção</th><th>Natureza</th><th>Nota</th></tr></thead><tbody>
 <tr><td>Despesas não documentadas ou com documento inválido</td><td>Permanente</td><td>Gasto real que nunca é aceite; pode gerar tributação autónoma</td></tr>
 <tr><td>Multas, coimas e juros por infracções</td><td>Permanente</td><td>Inclui juros compensatórios e de mora</td></tr>
 <tr><td>O próprio Imposto Industrial contabilizado como custo</td><td>Permanente</td><td>Acresce sempre no apuramento</td></tr>
 <tr><td>Provisões não previstas ou acima dos limites legais</td><td>Temporária</td><td>Reverte quando o gasto se concretiza</td></tr>
 <tr><td>Amortizações acima das taxas máximas ou de bens não amortizáveis</td><td>Temporária</td><td>Reverte ao longo da vida útil fiscal</td></tr>
 <tr><td>Donativos fora do regime do mecenato</td><td>Permanente</td><td>Verificar sempre o enquadramento do beneficiário</td></tr>
 <tr><td>Encargos não relacionados com a actividade</td><td>Permanente</td><td>Inclui despesas pessoais de sócios e gerentes</td></tr>
 <tr><td>Juros de suprimentos acima da taxa de referência</td><td>Permanente</td><td>Risco associado de requalificação em dividendos</td></tr>
 <tr><td>Indemnizações por eventos seguráveis não segurados</td><td>Permanente</td><td>—</td></tr>
 <tr><td>Perdas por imparidade não aceites fiscalmente</td><td>Temporária</td><td>Reverte com a realização da perda</td></tr>
 </tbody></table></div>
 <h3 style="font-size:18px">Deduções</h3>
 <div class="scrollx"><table class="mtabela"><tbody>
 <tr><td>Prejuízos fiscais de exercícios anteriores</td><td>Dedutíveis nos exercícios seguintes, nos termos e prazos do Código; controlar por ano de origem</td></tr>
 <tr><td>Rendimentos já tributados noutros impostos</td><td>Nos casos e condições previstos, para evitar dupla tributação económica</td></tr>
 <tr><td>Benefícios fiscais aprovados</td><td>Exigem acto de aprovação e registo; caducam se cessarem os pressupostos</td></tr>
 <tr><td>Reversão de correcções temporárias de exercícios anteriores</td><td>Provisões e amortizações antes acrescidas, no exercício em que passam a ser aceites</td></tr>
 </tbody></table></div>`},

{id:'obr',n:'Obrigações',h:`
 <h3>Obrigações declarativas</h3>
 <p>O que se entrega, por quem e quando. As submissões são, em regra, electrónicas através do Portal do Contribuinte.</p>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Obrigação</th><th>Quem</th><th>Periodicidade e prazo</th></tr></thead><tbody>
 <tr><td>Declaração de início de actividade</td><td>Todos os contribuintes</td><td>Antes do início efectivo</td></tr>
 <tr><td>Declaração de alterações</td><td>Todos</td><td>Quando mudem elementos do cadastro</td></tr>
 <tr><td>Declaração de cessação de actividade</td><td>Todos</td><td>Após a cessação, nos termos do Código</td></tr>
 <tr><td>Declaração periódica de IVA</td><td>Regime geral</td><td>Mensal, até ao último dia do mês seguinte</td></tr>
 <tr><td>Declaração simplificada de IVA</td><td>Regime simplificado</td><td>Mensal, por via electrónica</td></tr>
 <tr><td>Declaração Modelo 1 — Imposto Industrial</td><td>Regime Geral</td><td>Anual, até 31 de Maio</td></tr>
 <tr><td>Declaração Modelo 2 — Imposto Industrial</td><td>Regime Simplificado</td><td>Anual, até ao último dia útil de Abril</td></tr>
 <tr><td>Autoliquidação provisória de 2% sobre vendas do 1.º semestre</td><td>Regime Geral</td><td>Até ao último dia útil de Agosto</td></tr>
 <tr><td>Entrega de IRT retido e de retenções na fonte</td><td>Substitutos tributários</td><td>Mensal, até ao fim do mês seguinte</td></tr>
 <tr><td>Contribuições para a Segurança Social</td><td>Entidades empregadoras</td><td>Mensal, até ao dia 10</td></tr>
 <tr><td>Imposto de Selo</td><td>Sujeitos passivos das verbas aplicáveis</td><td>Mensal, em regra até ao último dia útil do mês seguinte</td></tr>
 <tr><td>Imposto Predial sobre a detenção</td><td>Proprietários</td><td>Anual, até 31 de Dezembro do ano a que respeita</td></tr>
 <tr><td>Declaração anual de rendimentos dos Grupos B e C do IRT</td><td>Profissionais liberais e independentes</td><td>Anual, nos termos do Código</td></tr>
 <tr><td>Comunicação de facturas e ficheiro SAF-T (AO)</td><td>Utilizadores de software certificado</td><td>Nos termos da regulamentação aplicável</td></tr>
 </tbody></table></div>`},

{id:'praz',n:'Prazos estruturais',h:`
 <h3>Caducidade, prescrição e juros</h3>
 <p>Os prazos que definem até quando a administração pode agir e até quando o contribuinte pode reagir.</p>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Instituto</th><th>Prazo</th><th>Nota</th></tr></thead><tbody>
 <tr><td>Caducidade do direito à liquidação</td><td class="n">5 anos</td><td>Alargado para 10 anos quando o retardamento resulte de crime tributário</td></tr>
 <tr><td>Prescrição da dívida tributária</td><td class="n">5 anos</td><td>Suspende-se com citação, reclamação, impugnação e recurso contencioso; o efeito cessa se o processo estiver parado mais de 2 anos</td></tr>
 <tr><td>Pedido de crédito tributário pelo contribuinte</td><td class="n">5 anos</td><td>Na falta de disposição especial</td></tr>
 <tr><td>Juros de mora</td><td class="n">Até 5 anos</td><td>Por cada mês ou fracção; taxa igual à dos juros compensatórios; não há juros sobre juros da mesma natureza</td></tr>
 <tr><td>Redução de juros compensatórios por pagamento espontâneo</td><td class="n">30%</td><td>Se a dívida for paga espontaneamente dentro de 15 dias</td></tr>
 <tr><td>Mínimo de tributação</td><td class="n">1.000 Kz</td><td>Não há liquidação oficiosa ou adicional abaixo deste agregado</td></tr>
 <tr><td>Confirmação superior de decisão favorável ao contribuinte</td><td class="n">10.000.000 Kz</td><td>Exoneração acima deste valor exige confirmação do escalão superior, sob pena de nulidade</td></tr>
 <tr><td>Caducidade de isenção na aquisição de bens</td><td class="n">5 anos</td><td>Se os bens forem alienados nesse período após a aquisição</td></tr>
 <tr><td>Aplicação da norma antiabuso</td><td class="n">Juros de 2,5%</td><td>Além da desconsideração dos actos e da tributação segundo a substância económica</td></tr>
 </tbody></table></div>
 <div class="alerta"><b>Confirmar sempre.</b> As taxas de juro compensatório e de mora são fixadas por referência a indexantes que variam. Antes de quantificar uma regularização, confirmar a taxa em vigor junto da AGT.</div>`},

{id:'cont',n:'Contencioso',h:`
 <h3>Do procedimento ao tribunal</h3>
 <p>A sequência típica desde a inspecção até à execução, com os prazos que não se podem perder.</p>
 <ol class="fluxo">
 <li><b>Ordem de serviço e procedimento de inspecção</b><span class="pz">Âmbito delimitado</span><p>Identifica tributos e exercícios abrangidos. A inspecção não pode extravasar este âmbito sem nova ordem. O contribuinte tem deveres de colaboração; a recusa injustificada legitima métodos indirectos.</p></li>
 <li><b>Direito de audição prévia</b><span class="pz">30 dias</span><p>Notificação acompanhada do projecto de decisão ou do relatório de inspecção. A fase mais barata para juntar prova e eliminar correcções. Dispensada nos casos legalmente previstos, incluindo determinação oficiosa por critérios objectivos.</p></li>
 <li><b>Relatório final e liquidação adicional</b><span class="pz">Com juros e multa</span><p>A notificação da liquidação inclui os adicionais cobrados em conjunto: juros, multa e demais acréscimos legais.</p></li>
 <li><b>Reclamação administrativa</b><span class="pz">30 dias da notificação</span><p>Considera-se omitido o dever de resposta ao fim de 45 dias. Exoneração superior a 10.000.000 Kz exige confirmação do escalão superior. Requerer juros indemnizatórios desde logo, se houver erro dos serviços.</p></li>
 <li><b>Recurso hierárquico</b><span class="pz">Dirigido ao órgão máximo da AT</span><p>Discute a decisão final do procedimento. O direito de audição só existe se não tiver sido exercido antes por facto imputável à administração.</p></li>
 <li><b>Impugnação judicial</b><span class="pz">Tribunal Fiscal e Aduaneiro</span><p>Discute a legalidade do acto tributário. Não depende de prévia reclamação ou recurso hierárquico. O direito de impugnação não é renunciável, salvo nos casos previstos na lei.</p></li>
 <li><b>Execução fiscal e oposição</b><span class="pz">Garantia em 15 dias</span><p>A oposição discute a exigibilidade — pagamento, prescrição, ilegitimidade —, não a legalidade. Informada a pendência de reclamação ou impugnação, o executado é notificado para prestar garantia idónea em 15 dias; sem garantia, procede-se de imediato à penhora, ficando a execução suspensa se a penhora abranger bens suficientes.</p></li>
 </ol>`},

{id:'cont2',n:'Contabilização',h:`
 <h3>Lançamentos-tipo</h3>
 <p>A numeração das contas segue o plano de contas em uso na entidade; o que importa é a natureza e a segregação das subcontas do Estado, sem a qual nenhuma reconciliação é possível.</p>
 <h3 style="font-size:18px">Venda com IVA e apuramento</h3>
 <div class="lanc"><span class="d">D</span> Clientes <span class="v">11.400.000</span><br><span class="c">C</span> Vendas e prestações de serviços <span class="v">10.000.000</span><br><span class="c">C</span> Estado — IVA liquidado <span class="v">1.400.000</span><br><br><span class="d">D</span> Estado — IVA liquidado <span class="v">1.400.000</span><br><span class="c">C</span> Estado — IVA dedutível <span class="v">840.000</span><br><span class="c">C</span> Estado — IVA a pagar <span class="v">560.000</span></div>
 <h3 style="font-size:18px">Factura ao Estado com cativação total</h3>
 <div class="lanc"><span class="d">D</span> Clientes <span class="v">25.000.000</span><br><span class="d">D</span> Estado — IVA cativo <span class="v">3.500.000</span><br><span class="c">C</span> Vendas e prestações de serviços <span class="v">25.000.000</span><br><span class="c">C</span> Estado — IVA liquidado <span class="v">3.500.000</span></div>
 <h3 style="font-size:18px">Processamento de salários</h3>
 <div class="lanc"><span class="d">D</span> Custos com o pessoal — remunerações <span class="v">915.000</span><br><span class="d">D</span> Custos com o pessoal — encargos sobre remunerações <span class="v">73.200</span><br><span class="c">C</span> Estado — IRT retido <span class="v">153.760</span><br><span class="c">C</span> Segurança Social a pagar <span class="v">100.650</span><br><span class="c">C</span> Pessoal — remunerações a pagar <span class="v">733.790</span></div>
 <h3 style="font-size:18px">Serviço adquirido com retenção</h3>
 <div class="lanc"><span class="d">D</span> Fornecimentos e serviços externos <span class="v">5.000.000</span><br><span class="d">D</span> Estado — IVA dedutível <span class="v">700.000</span><br><span class="c">C</span> Estado — retenções na fonte (6,5%) <span class="v">325.000</span><br><span class="c">C</span> Fornecedores <span class="v">5.375.000</span></div>
 <h3 style="font-size:18px">Distribuição de lucros</h3>
 <div class="lanc"><span class="d">D</span> Resultados transitados <span class="v">10.000.000</span><br><span class="c">C</span> Estado — IAC retido (10%) <span class="v">1.000.000</span><br><span class="c">C</span> Accionistas / Sócios <span class="v">9.000.000</span></div>
 <h3 style="font-size:18px">Imposto do exercício e regularização</h3>
 <div class="lanc"><span class="d">D</span> Imposto sobre o rendimento do exercício <span class="v">22.575.000</span><br><span class="c">C</span> Estado — Imposto Industrial a pagar <span class="v">22.575.000</span><br><br><span class="d">D</span> Estado — Imposto Industrial a pagar <span class="v">22.575.000</span><br><span class="c">C</span> Estado — pagamento provisório <span class="v">2.000.000</span><br><span class="c">C</span> Estado — retenções sofridas <span class="v">3.500.000</span><br><span class="c">C</span> Depósitos à ordem <span class="v">17.075.000</span></div>
 <h3 style="font-size:18px">As três reconciliações mensais</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Reconciliação</th><th>O que se cruza</th><th>O que uma divergência indicia</th></tr></thead><tbody>
 <tr><td>IVA</td><td>IVA liquidado declarado contra volume de negócios contabilizado, ajustado de isentas, exportações e notas de crédito</td><td>Omissão de proveitos ou erro de enquadramento</td></tr>
 <tr><td>Retenções</td><td>Retido e declarado contra movimentos das contas de terceiros</td><td>Retenção não efectuada ou retida e não entregue</td></tr>
 <tr><td>Contas do Estado</td><td>Saldos das subcontas contra extractos do Portal do Contribuinte</td><td>Erros de imputação ou pagamentos não relevados</td></tr>
 </tbody></table></div>`},

{id:'esp',n:'Regimes especiais',h:`
 <h3>Fora dos códigos gerais</h3>
 <p>Nos regimes especiais, a lei geral é supletiva. Antes de aplicar qualquer código, verifica-se o contrato, o título e o acto de aprovação.</p>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Regime</th><th>Enquadramento</th><th>Notas</th></tr></thead><tbody>
 <tr><td>Actividades petrolíferas</td><td>Lei própria e contratos de concessão ou de partilha de produção</td><td>Combina imposto sobre a produção, imposto sobre o rendimento do petróleo com taxas superiores à taxa geral e variáveis conforme o tipo de contrato, imposto de transacção e taxa de superfície por km² concessionado. Regras próprias de recuperação de custos e amortização.</td></tr>
 <tr><td>Actividade mineira</td><td>Código Mineiro</td><td>Imposto Industrial acrescido de imposto sobre o valor dos recursos minerais extraídos, com taxa variável por categoria — superior em pedras e metais preciosos, inferior em minerais de construção. Contribuições para o desenvolvimento local associadas ao título.</td></tr>
 <tr><td>Investimento privado</td><td>Lei do Investimento Privado</td><td>Reduções de taxa e isenções temporárias por zona de desenvolvimento e sector prioritário, em Imposto Industrial, Imposto Predial, Imposto de Selo e direitos aduaneiros. Dependem de registo e aprovação prévia e caducam se cessarem os pressupostos.</td></tr>
 <tr><td>Sector agrícola e pecuário</td><td>OGE 2026</td><td>Dedutibilidade dos custos com infra-estruturas necessárias à produção e ao escoamento, por cinco anos, mediante aprovação prévia da AGT. Taxa de Imposto Industrial de 10%.</td></tr>
 <tr><td>Projectos aprovados pelo Titular do Poder Executivo</td><td>OGE 2026</td><td>Isenção de direitos aduaneiros, Imposto Predial, IVA e Imposto de Selo, mediante parecer prévio do Ministério das Finanças; aplica-se o estatuto de agente cativador para efeitos de IVA.</td></tr>
 <tr><td>Cabinda</td><td>Regime territorial de IVA</td><td>Taxa de 2% na importação de mercadorias e na transmissão de bens.</td></tr>
 <tr><td>Operadores Económicos Autorizados</td><td>Regime aduaneiro</td><td>Benefícios de simplificação e facilitação previstos no OGE 2026.</td></tr>
 </tbody></table></div>
 <div class="alerta"><b>Ponto crítico.</b> Os benefícios não operam automaticamente. Um benefício usufruído sem o acto que o titula é uma correcção certa, com juros e multa.</div>`},

{id:'leg',n:'Legislação',h:`
 <h3>Mapa dos diplomas</h3>
 <p>Onde procurar cada coisa. A regra de ouro é começar sempre pelo código do imposto em causa e só depois recorrer ao Código Geral Tributário, que é supletivo para o que os códigos especiais não regulem.</p>
 <h3 style="font-size:19px">Estrutura geral do sistema</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Diploma</th><th>O que regula</th></tr></thead><tbody>
 <tr><td>Constituição da República de Angola</td><td>Princípios da legalidade tributária, da capacidade contributiva e da não retroactividade. Nenhum imposto pode ser criado ou agravado senão por lei.</td></tr>
 <tr><td>Código Geral Tributário — Lei n.º 21/20, de 9 de Julho</td><td>Relação jurídica tributária, sujeitos, obrigação principal e acessórias, caducidade, prescrição, juros, garantias do contribuinte, procedimento, reclamação e norma antiabuso.</td></tr>
 <tr><td>Código do Processo Tributário</td><td>Impugnação judicial, acções e meios processuais no Tribunal Fiscal e Aduaneiro.</td></tr>
 <tr><td>Código das Execuções Fiscais</td><td>Cobrança coerciva, citação, garantia, penhora, oposição e reclamação de créditos.</td></tr>
 <tr><td>Lei do Orçamento Geral do Estado — Lei n.º 14/25, de 30 de Dezembro (OGE 2026)</td><td>Alterações fiscais do ano: tabela do IRT, taxas do IAC, benefícios sectoriais, direitos aduaneiros, Contribuição Especial sobre Operações Cambiais.</td></tr>
 </tbody></table></div>
 <h3 style="font-size:19px">Códigos dos impostos</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Imposto</th><th>Diploma</th></tr></thead><tbody>
 <tr><td>IVA</td><td>Lei n.º 7/19, de 24 de Abril, com as alterações posteriores, incluindo a Lei n.º 17/19, a Lei n.º 42/20 e a Lei n.º 14/23</td></tr>
 <tr><td>Imposto Industrial</td><td>Lei n.º 19/14, de 22 de Outubro, com as alterações da Lei n.º 26/20, de 20 de Julho</td></tr>
 <tr><td>Regime de reintegrações e amortizações</td><td>Decreto Presidencial n.º 207/15, de 5 de Novembro</td></tr>
 <tr><td>Regime das provisões</td><td>Decreto Presidencial n.º 204/15, de 28 de Outubro</td></tr>
 <tr><td>IRT</td><td>Código do IRT, com as alterações da Lei n.º 28/20, de 22 de Julho, e a tabela em vigor aprovada pelo OGE 2026</td></tr>
 <tr><td>Imposto sobre a Aplicação de Capitais</td><td>Código do IAC, com a taxa revista pelo OGE 2026</td></tr>
 <tr><td>Imposto Predial</td><td>Lei n.º 20/20, de 9 de Julho, que revogou o Código do Imposto Predial Urbano e a Sisa</td></tr>
 <tr><td>Imposto de Selo</td><td>Código do Imposto de Selo e respectiva tabela anexa</td></tr>
 <tr><td>Imposto Especial de Consumo</td><td>Lei n.º 8/19, de 24 de Abril, e tabela anexa</td></tr>
 <tr><td>Direitos aduaneiros</td><td>Código Aduaneiro e Pauta Aduaneira, com as alterações anuais do OGE</td></tr>
 <tr><td>Facturação</td><td>Regime Jurídico das Facturas e Documentos Equivalentes e regras dos programas de facturação certificados</td></tr>
 </tbody></table></div>
 <h3 style="font-size:19px">Regimes especiais e sectoriais</h3>
 <div class="scrollx"><table class="mtabela"><tbody>
 <tr><td>Lei do Investimento Privado</td><td>Benefícios por zona de desenvolvimento e sector prioritário, condicionados a registo e aprovação prévia</td></tr>
 <tr><td>Lei da Tributação das Actividades Petrolíferas</td><td>Figuras tributárias próprias do sector, conjugadas com os contratos de concessão e de partilha de produção</td></tr>
 <tr><td>Código Mineiro</td><td>Imposto sobre o valor dos recursos minerais e obrigações associadas ao título mineiro</td></tr>
 <tr><td>Legislação da protecção social obrigatória</td><td>Contribuições para a Segurança Social, 3% do trabalhador e 8% da entidade empregadora</td></tr>
 </tbody></table></div>
 <div class="alerta"><b>Antes de citar.</b> A legislação fiscal angolana é alterada quase todos os anos pela lei do Orçamento. Confirmar sempre a versão consolidada em vigor no Portal do Contribuinte ou no Diário da República antes de fundamentar uma posição.</div>`},

{id:'sanc',n:'Infracções',h:`
 <h3>Regime sancionatório e situação tributária</h3>
 <p>As consequências do incumprimento organizam-se em três planos que se acumulam: o imposto em falta, os acréscimos, e os efeitos indirectos sobre a actividade.</p>
 <h3 style="font-size:19px">Os três planos</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Plano</th><th>Conteúdo</th><th>Observação</th></tr></thead><tbody>
 <tr><td>Imposto</td><td>O tributo que deixou de ser liquidado ou entregue</td><td>Devido na íntegra, mesmo quando a retenção não foi feita</td></tr>
 <tr><td>Acréscimos</td><td>Juros compensatórios, juros de mora e multa</td><td>Juros de mora por cada mês ou fracção, até 5 anos; redução de 30% dos juros compensatórios no pagamento espontâneo em 15 dias</td></tr>
 <tr><td>Efeitos indirectos</td><td>Situação tributária não regularizada</td><td>Impede o desalfandegamento de mercadorias e condiciona a contratação com o Estado e o acesso a benefícios</td></tr>
 </tbody></table></div>
 <h3 style="font-size:19px">Infracções mais frequentes</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Infracção</th><th>Natureza</th><th>Nota</th></tr></thead><tbody>
 <tr><td>Falta de entrega da declaração, ainda que sem imposto a pagar</td><td>Obrigação acessória</td><td>A multa aplica-se à falta de declaração, independentemente do valor apurado</td></tr>
 <tr><td>Entrega da declaração fora de prazo</td><td>Obrigação acessória</td><td>Regularização espontânea antes de qualquer acção inspectiva atenua a penalização</td></tr>
 <tr><td>Falta de pagamento ou pagamento insuficiente</td><td>Obrigação principal</td><td>Juros compensatórios e de mora sobre o valor em falta</td></tr>
 <tr><td>Falta de retenção na fonte</td><td>Substituição tributária</td><td>Quem devia reter responde pelo imposto, mesmo que o beneficiário o tenha declarado</td></tr>
 <tr><td>Retenção efectuada e não entregue</td><td>Substituição tributária</td><td>A mais grave: no IRT, o OGE 2026 reduziu a multa para o valor do imposto em falta, em vez do dobro, sem prejuízo de procedimento criminal em caso de crime tributário</td></tr>
 <tr><td>Emissão de factura sem os requisitos legais ou fora de software certificado</td><td>Obrigação acessória</td><td>Compromete a dedução e o custo do lado do adquirente</td></tr>
 <tr><td>Recusa injustificada de colaboração em inspecção</td><td>Procedimental</td><td>Legitima o recurso a métodos indirectos e inverte o ónus da prova</td></tr>
 <tr><td>Actos com abuso de formas jurídicas para obter vantagem fiscal</td><td>Antiabuso</td><td>Desconsideração dos actos, tributação segundo a substância e juros compensatórios de 2,5%</td></tr>
 </tbody></table></div>
 <div class="alerta"><b>Hierarquia de gravidade.</b> Falhar uma declaração é diferente de falhar um pagamento, e ambos são diferentes de reter dinheiro de terceiros e não o entregar. Quando é preciso escolher onde aplicar tesouraria escassa, a ordem de prioridade é: entregar o que foi retido, depois o imposto próprio, depois regularizar declarações. Nunca ao contrário.</div>`},

{id:'chk',n:'Checklists',h:`
 <h3>Rotinas de controlo</h3>
 <p>Três listas que resolvem a maior parte dos problemas antes de eles existirem. Foram escritas para serem percorridas, não lidas.</p>
 <h3 style="font-size:19px">Fecho mensal</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Verificação</th><th>Porquê</th></tr></thead><tbody>
 <tr><td>Todas as facturas do mês foram emitidas em software certificado e comunicadas</td><td>Facturas fora do sistema não existem para a administração</td></tr>
 <tr><td>IVA liquidado declarado bate com o volume de negócios contabilizado</td><td>É o primeiro cruzamento de qualquer inspecção</td></tr>
 <tr><td>IVA cativo por clientes do Estado e da banca está registado em subconta própria</td><td>Sem isso, o apuramento fica errado e a reconciliação não fecha</td></tr>
 <tr><td>Todos os pagamentos a prestadores de serviços foram cruzados com as retenções declaradas</td><td>Evita descobrir retenções em falta dois anos depois, em inspecção</td></tr>
 <tr><td>Facturas mistas separam bens de serviços</td><td>A retenção incide apenas sobre a componente de serviços</td></tr>
 <tr><td>Valor do IVA cobrado foi separado da tesouraria operacional</td><td>Impede a espiral de dívida fiscal por gasto de dinheiro do Estado</td></tr>
 <tr><td>INSS entregue até ao dia 10</td><td>Prazo distinto e mais curto do que o dos impostos</td></tr>
 <tr><td>Saldos das contas do Estado conciliados com o extracto do Portal do Contribuinte</td><td>Saldos antigos sem explicação são quase sempre erros de imputação</td></tr>
 </tbody></table></div>
 <h3 style="font-size:19px">Fecho anual</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Verificação</th><th>Porquê</th></tr></thead><tbody>
 <tr><td>Mapa de correcções fiscais elaborado, com cada linha referenciada ao documento de suporte</td><td>É o documento que se entrega numa inspecção</td></tr>
 <tr><td>Diferenças permanentes separadas das temporárias</td><td>Só as temporárias geram imposto diferido</td></tr>
 <tr><td>Prejuízos fiscais controlados por ano de origem</td><td>O direito à dedução tem prazo e perde-se por falta de controlo</td></tr>
 <tr><td>Mapas de amortizações conferidos contra as taxas máximas legais</td><td>Excesso não corrigido é correcção certa</td></tr>
 <tr><td>Inventário físico realizado e valorizado</td><td>Divergências de inventário indiciam omissão de proveitos</td></tr>
 <tr><td>Pagamento provisório de Agosto e retenções sofridas apurados e deduzidos</td><td>Evita pagar duas vezes o mesmo imposto</td></tr>
 <tr><td>Benefícios fiscais aplicados têm acto de aprovação em arquivo</td><td>Benefício sem título é correcção com juros e multa</td></tr>
 <tr><td>Enquadramento em IVA confirmado face ao volume de negócios do ano</td><td>Ultrapassar um limiar obriga a comunicar a alteração de regime</td></tr>
 </tbody></table></div>
 <h3 style="font-size:19px">Antes de assinar um contrato internacional</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Verificação</th><th>Porquê</th></tr></thead><tbody>
 <tr><td>O fornecedor tem estabelecimento estável em Angola?</td><td>Muda todo o enquadramento, de retenção para tributação plena</td></tr>
 <tr><td>O contrato separa serviços, licenças e assistência técnica?</td><td>A qualificação determina a taxa; o conjunto tende a ser tributado pela mais alta</td></tr>
 <tr><td>O preço é bruto ou líquido de impostos, e está escrito?</td><td>O silêncio custa cerca de 17,6% num contrato com retenção de 15%</td></tr>
 <tr><td>Existe convenção aplicável e certificado de residência obtido antes do pagamento?</td><td>Sem prova no momento devido, aplica-se a taxa interna</td></tr>
 <tr><td>A CEOC foi somada ao orçamento da operação?</td><td>Acresce à retenção e ao IVA autoliquidado, e sem ela a transferência não sai</td></tr>
 <tr><td>Há direito integral à dedução do IVA autoliquidado?</td><td>Sem ele, a autoliquidação deixa de ser neutra e vira custo</td></tr>
 </tbody></table></div>`},

{id:'font',n:'Fontes e verificação',h:`
 <h3>Como usar este portal sem correr riscos</h3>
 <p>Um material de estudo vale pelo que se pode confirmar. Esta secção diz de onde vem o conteúdo, o que está verificado, o que exige confirmação caso a caso, e como confirmar.</p>

 <h3 style="font-size:19px">Fontes primárias — a consultar sempre</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Fonte</th><th>Para quê</th></tr></thead><tbody>
 <tr><td>Portal do Contribuinte — <span class="mono">portaldocontribuinte.minfin.gov.ao</span></td><td>Fichas oficiais de cada imposto, formulários, prazos e submissão electrónica</td></tr>
 <tr><td>Portal da AGT — <span class="mono">agt.minfin.gov.ao</span></td><td>Medidas fiscais do OGE em vigor, circulares, instruções e comunicados</td></tr>
 <tr><td>Simulador oficial de IRT — <span class="mono">quiosqueagt.minfin.gov.ao</span></td><td>Confirmar o cálculo do IRT do Grupo A contra a fonte oficial</td></tr>
 <tr><td>Diário da República</td><td>Texto integral das leis, decretos e respectivas alterações</td></tr>
 <tr><td>Ordem dos Contabilistas e Peritos Contabilistas de Angola</td><td>Orientações técnicas e materiais de formação profissional</td></tr>
 </tbody></table></div>

 <h3 style="font-size:19px">Estado de verificação do conteúdo</h3>
 <p>Nem tudo tem o mesmo grau de certeza. Esta distinção é deliberada e deve orientar a forma como usas cada número.</p>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Grau</th><th>O que abrange</th><th>Como usar</th></tr></thead><tbody>
 <tr><td><b>Estável e verificado</b></td><td>Tabela do IRT do Grupo A e limite de isenção de 150.000 Kz; taxas gerais de IVA (14%), Imposto Industrial (25%, 10%, 35%), IAC (10% e 15%), Imposto Predial; limiares de IVA de 25.000.000 e 350.000.000 Kz; retenções de 6,5% e 15%; contribuições de 3% e 8%; prazos declarativos de Abril, Maio, Agosto e Dezembro</td><td>Podes estudar e aplicar directamente, confirmando a vigência anual</td></tr>
 <tr><td><b>Verificado mas volátil</b></td><td>Medidas do OGE que são renovadas ano a ano: CEOC, taxa mínima de direitos aduaneiros, benefícios agrícolas e pecuários, isenções de Imposto de Selo, redução do Predial nas transmissões habitacionais</td><td>Confirmar na lei do Orçamento do ano em causa antes de aplicar</td></tr>
 <tr><td><b>Depende de acto ou aprovação</b></td><td>Benefícios ao investimento privado; taxa reduzida de IVA de 5% em equipamentos industriais; diferimento de IVA na importação; dedutibilidade de infra-estruturas agrícolas; aplicação de convenções de dupla tributação</td><td>Nunca aplicar sem o acto de aprovação ou o certificado em arquivo</td></tr>
 <tr><td><b>Exige confirmação caso a caso</b></td><td>Taxas de juro compensatório e de mora, fixadas por referência a indexantes; montantes de multa concretos; classificação pautal de mercadorias; dedutibilidade de combustíveis; verbas específicas da tabela do Imposto de Selo; regras contratuais do sector petrolífero</td><td>Confirmar junto da AGT ou de um profissional antes de quantificar</td></tr>
 </tbody></table></div>

 <h3 style="font-size:19px">Números que mudaram e ainda circulam errados</h3>
 <p>Materiais desactualizados são a principal causa de erro em Angola, porque a lei do Orçamento altera o sistema quase todos os anos. Estes são os casos que mais se encontram.</p>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Matéria</th><th>Valor antigo, ainda em circulação</th><th>Valor em vigor</th></tr></thead><tbody>
 <tr><td>Limite de isenção do IRT</td><td class="n">100.000 Kz</td><td class="n">150.000 Kz</td></tr>
 <tr><td>Imposto de Selo, verba 23.3, recibo de quitação</td><td class="n">1%</td><td class="n">7%, com excepções a 1%</td></tr>
 <tr><td>IAC — taxa reduzida de determinados rendimentos</td><td class="n">5%</td><td class="n">Eliminada; passam a 10%</td></tr>
 <tr><td>Dedução admitida no regime simplificado de IVA</td><td class="n">7% do suportado</td><td class="n">10% do suportado</td></tr>
 <tr><td>Multa por IRT retido e não entregue</td><td class="n">Dobro do imposto</td><td class="n">Valor do imposto em falta</td></tr>
 <tr><td>Limiar de exclusão de IVA</td><td class="n">10.000.000 Kz</td><td class="n">25.000.000 Kz</td></tr>
 <tr><td>Imposto Predial Urbano e Sisa</td><td class="n">Códigos autónomos</td><td class="n">Substituídos pelo Imposto Predial</td></tr>
 </tbody></table></div>
 <div class="alerta"><b>Regra de leitura.</b> Antes de aceitar qualquer número sobre fiscalidade angolana — deste portal ou de outro material — verifica a que ano se refere. Um documento de 2022 sobre IRT está errado hoje, e um de 2024 sobre a verba 23.3 pode estar certo. A data é tão importante como o número.</p></div>

 <h3 style="font-size:19px">Método de estudo sugerido</h3>
 <ol class="fluxo">
 <li><b>Percorre uma trilha até ao fim</b><span class="pz">Compreensão</span><p>Escolhe o percurso mais próximo da tua situação e faz os módulos por ordem, respondendo à pergunta de cada um. A ordem foi construída para que cada módulo assente no anterior.</p></li>
 <li><b>Abre a ficha de cada imposto que apareceu</b><span class="pz">Referência</span><p>A ficha dá-te a estrutura completa: quem paga, facto gerador, isenções, taxas, prazos, erros frequentes e base legal. Passa a profundidade para Técnico e verás também contabilização e obrigações acessórias.</p></li>
 <li><b>Refaz os cálculos nos simuladores</b><span class="pz">Aplicação</span><p>Introduz os teus próprios números. Os simuladores mostram a conta passo a passo — o objectivo é perceberes o mecanismo, não obteres o resultado.</p></li>
 <li><b>Trabalha um caso prático do princípio ao fim</b><span class="pz">Integração</span><p>Lê o enunciado, resolve sozinho no papel, e só depois compara com a resolução. É aqui que se descobre o que ainda não se percebeu.</p></li>
 <li><b>Testa-te no quiz do nível seguinte</b><span class="pz">Verificação</span><p>Cada erro traz explicação. Abaixo de 80%, volta aos módulos ligados aos temas que falhaste antes de avançar.</p></li>
 <li><b>Confirma na fonte antes de decidir</b><span class="pz">Prática</span><p>Para estudar, este portal chega. Para decidir sobre dinheiro real — um contrato, uma declaração, uma regularização — confirma no Portal do Contribuinte ou com um contabilista. É a diferença entre saber e aplicar.</p></li>
 </ol>

 <h3 style="font-size:19px">Como esclarecer uma dúvida concreta</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Tipo de dúvida</th><th>Onde resolver</th></tr></thead><tbody>
 <tr><td>Qual é a taxa, o prazo ou o formulário</td><td>Ficha do imposto neste portal, depois Portal do Contribuinte para confirmar</td></tr>
 <tr><td>Em que regime me enquadro</td><td>Simulador de diagnóstico de regime, depois confirmação do cadastro na AGT</td></tr>
 <tr><td>Como se calcula um valor concreto</td><td>Simulador correspondente, e o simulador oficial da AGT no caso do IRT</td></tr>
 <tr><td>Como se lança na contabilidade</td><td>Bloco de contabilização e casos práticos, com validação do contabilista responsável</td></tr>
 <tr><td>Interpretação de uma norma num caso específico</td><td>Pedido de informação vinculativa à AGT, ou parecer profissional</td></tr>
 <tr><td>Contestação de uma liquidação</td><td>Bloco de contencioso para perceber prazos e meios, e apoio jurídico para executar</td></tr>
 </tbody></table></div>
 <div class="alerta"><b>O que este portal não substitui.</b> Não substitui a lei, não substitui a AGT e não substitui um contabilista ou advogado. Serve para compreender o sistema, calcular com método e saber que perguntas fazer — que é, na prática, o que falta à maior parte das pessoas quando chegam ao escritório do contabilista.</div>`},

{id:'ref',n:'Valores de referência',h:`
 <h3>Números que se consultam todos os dias</h3>
 <div class="scrollx"><table class="mtabela"><thead><tr><th>Referência</th><th>Valor</th></tr></thead><tbody>
 <tr><td>IVA — taxa geral</td><td class="n">14%</td></tr>
 <tr><td>IVA — taxa reduzida para equipamentos industriais, com aprovação da AGT</td><td class="n">5%</td></tr>
 <tr><td>IVA — Cabinda, importação e transmissão de bens</td><td class="n">2%</td></tr>
 <tr><td>IVA — regime simplificado, sobre volume de negócios recebido</td><td class="n">7%</td></tr>
 <tr><td>IVA — dedução admitida no regime simplificado</td><td class="n">10% do suportado</td></tr>
 <tr><td>IVA — limiar do regime de exclusão</td><td class="n">abaixo de 25.000.000 Kz</td></tr>
 <tr><td>IVA — limiar do regime geral</td><td class="n">a partir de 350.000.000 Kz</td></tr>
 <tr><td>IVA — opção pelo regime de caixa, no regime geral</td><td class="n">até 2.000.000.000 Kz</td></tr>
 <tr><td>Imposto Industrial — taxa geral</td><td class="n">25%</td></tr>
 <tr><td>Imposto Industrial — sector primário</td><td class="n">10%</td></tr>
 <tr><td>Imposto Industrial — banca, seguros, telecomunicações e petrolíferas angolanas</td><td class="n">35%</td></tr>
 <tr><td>Imposto Industrial — pagamento provisório sobre vendas do 1.º semestre</td><td class="n">2%</td></tr>
 <tr><td>Retenção sobre serviços — entidades residentes</td><td class="n">6,5%</td></tr>
 <tr><td>Retenção sobre serviços — não residentes sem estabelecimento estável</td><td class="n">15%</td></tr>
 <tr><td>IRT — limite de isenção mensal, Grupo A</td><td class="n">150.000 Kz</td></tr>
 <tr><td>IRT — taxa marginal máxima</td><td class="n">25%</td></tr>
 <tr><td>IRT — Grupo C com facturação até 10.000.000 Kz</td><td class="n">6,5%</td></tr>
 <tr><td>IRT — Grupo C do sector primário acima de 10.000.000 Kz</td><td class="n">10%</td></tr>
 <tr><td>IRT — exclusão de subsídio de transporte e de alimentação</td><td class="n">30.000 Kz cada</td></tr>
 <tr><td>Segurança Social — trabalhador e empregador</td><td class="n">3% + 8%</td></tr>
 <tr><td>IAC — Secção A, juros e mora</td><td class="n">15%</td></tr>
 <tr><td>IAC — Secção B, dividendos e royalties</td><td class="n">10%</td></tr>
 <tr><td>Imposto Predial — detenção, sobre o excedente de 5.000.000 Kz do valor patrimonial</td><td class="n">0,5%</td></tr>
 <tr><td>Imposto Predial — terrenos para construção</td><td class="n">0,6%</td></tr>
 <tr><td>Imposto Predial — arrendamento, taxa efectiva sobre a renda bruta</td><td class="n">15%</td></tr>
 <tr><td>Imposto Predial — transmissão</td><td class="n">2%</td></tr>
 <tr><td>Imposto de Selo — recibo de quitação sobre operações isentas, verba 23.3</td><td class="n">7%</td></tr>
 <tr><td>Imposto de Selo — recibo de quitação, transporte aéreo internacional de passageiros e locação de imóveis</td><td class="n">1%</td></tr>
 <tr><td>Direitos aduaneiros — taxa mínima para 2026</td><td class="n">5%</td></tr>
 <tr><td>Caducidade do direito à liquidação</td><td class="n">5 anos, ou 10 em caso de crime tributário</td></tr>
 <tr><td>Prazo de reclamação administrativa</td><td class="n">30 dias</td></tr>
 <tr><td>Prazo de audição prévia</td><td class="n">30 dias</td></tr>
 <tr><td>Garantia idónea em execução fiscal</td><td class="n">15 dias</td></tr>
 </tbody></table></div>`}
];
let refAtual=0;
document.getElementById('subtabs').innerHTML=REF.map((b,i)=>`<button data-b="${i}" aria-current="${i===0}">${b.n}</button>`).join('');
document.getElementById('blocos').innerHTML=REF.map((b,i)=>`<div class="bloco ${i===0?'on':''}" id="b${i}">${b.h}</div>`).join('');
document.querySelectorAll('#subtabs button').forEach(bt=>bt.onclick=()=>{
  refAtual=+bt.dataset.b;
  document.querySelectorAll('#subtabs button').forEach(x=>x.setAttribute('aria-current',+x.dataset.b===refAtual));
  document.querySelectorAll('.bloco').forEach((x,i)=>x.classList.toggle('on',i===refAtual));
});

/* ==================== SIMULADORES AVANÇADOS ==================== */
/* 7 — gross-up */
function sim7(){
  const v=num(document.getElementById('s7v')),m=document.getElementById('s7m').value,t=parseFloat(document.getElementById('s7t').value)/100;
  const bruto=m==='liquido'?v/(1-t):v,ret=bruto*t,liq=bruto-ret;
  document.getElementById('s7res').innerHTML=`
   <div class="l"><span>Valor bruto da operação</span><span>${kz(bruto)}</span></div>
   <div class="l"><span>Retenção a entregar ao Estado (${(t*100).toFixed(1).replace('.',',')}%)</span><span>${kz(ret)}</span></div>
   <div class="l"><span>Valor recebido pelo fornecedor</span><span>${kz(liq)}</span></div>
   <div class="big"><span>Custo para a empresa</span><b>${kz(bruto)}</b></div>
   ${m==='liquido'?`<div class="l" style="margin-top:10px"><span>Desvio face ao valor acordado</span><span>+ ${((bruto/v-1)*100).toFixed(1).replace('.',',')}%</span></div>`:''}`;
  usouSim(7);
}
moeda(document.getElementById('s7v'),sim7);
document.getElementById('s7m').onchange=sim7;document.getElementById('s7t').onchange=sim7;sim7();

/* 8 — importação */
function sim8(){
  const v=num(document.getElementById('s8v')),d=num(document.getElementById('s8d'))/100,
        e=num(document.getElementById('s8e'))/100,x=num(document.getElementById('s8x'))/100;
  const dir=v*d,emo=v*x,iec=(v+dir)*e,baseIva=v+dir+emo+iec,iva=baseIva*.14;
  document.getElementById('s8res').innerHTML=`
   <div class="l"><span>Valor aduaneiro</span><span>${kz(v)}</span></div>
   <div class="l"><span>Direitos aduaneiros</span><span>+ ${kz(dir)}</span></div>
   <div class="l"><span>Emolumentos e taxas</span><span>+ ${kz(emo)}</span></div>
   <div class="l"><span>IEC (sobre valor aduaneiro + direitos)</span><span>+ ${kz(iec)}</span></div>
   <div class="l"><span>Base tributável do IVA</span><span>${kz(baseIva)}</span></div>
   <div class="l"><span>IVA 14%</span><span>+ ${kz(iva)}</span></div>
   <div class="big"><span>Desembolso na alfândega</span><b>${kz(dir+emo+iec+iva)}</b></div>
   <div class="l" style="margin-top:10px"><span>Custo de aquisição — regime geral, IVA dedutível</span><span>${kz(baseIva)}</span></div>
   <div class="l"><span>Custo de aquisição — regime de exclusão, IVA não dedutível</span><span>${kz(baseIva+iva)}</span></div>
   <div class="l"><span>Agravamento sobre o valor aduaneiro</span><span>+ ${v?((baseIva/v-1)*100).toFixed(1).replace('.',','):'0'}% / + ${v?(((baseIva+iva)/v-1)*100).toFixed(1).replace('.',','):'0'}%</span></div>`;
  usouSim(8);
}
['s8v','s8d','s8e','s8x'].forEach(id=>document.getElementById(id).addEventListener('input',sim8));sim8();

/* 9 — pro rata */
function sim9(){
  const a=num(document.getElementById('s9a')),b=num(document.getElementById('s9b')),c=num(document.getElementById('s9c'));
  const tot=a+b,pr=tot?Math.ceil(a/tot*100):0,ded=c*pr/100;
  document.getElementById('s9res').innerHTML=`
   <div class="l"><span>Operações com direito a dedução</span><span>${kz(a)}</span></div>
   <div class="l"><span>Operações isentas sem direito a dedução</span><span>${kz(b)}</span></div>
   <div class="l"><span>Total das operações</span><span>${kz(tot)}</span></div>
   <div class="big"><span>Pro rata de dedução</span><b>${pr}%</b></div>
   <div class="l" style="margin-top:10px"><span>IVA dedutível dos recursos mistos</span><span>${kz(ded)}</span></div>
   <div class="l"><span>IVA não dedutível, que passa a custo</span><span>${kz(c-ded)}</span></div>`;
  usouSim(9);
}
['s9a','s9b','s9c'].forEach(id=>moeda(document.getElementById(id),sim9));sim9();

/* 10 — IRT Grupos B e C */
function sim10(){
  const r=num(document.getElementById('s10r')),g=document.getElementById('s10g').value;
  let taxa,base,nota;
  if(g==='c1'){taxa=.065;base=r;nota='Taxa fixa de 6,5% sobre o volume total de vendas de bens e serviços não sujeitos a retenção na fonte, para contribuintes do Grupo C com facturação até 10.000.000 Kz no exercício anterior.';}
  else if(g==='c2'){taxa=.10;base=r;nota='Taxa de 10% aplicável aos contribuintes do Grupo C que exerçam actividades agrícolas, silvícolas, pecuárias ou piscatórias com volume de negócios superior a 10.000.000 Kz.';}
  else{taxa=.065;base=r;nota='Retenção na fonte de 6,5% efectuada pelas entidades com contabilidade organizada no momento do pagamento, considerada no apuramento anual do contribuinte.';}
  const imp=base*taxa;
  document.getElementById('s10res').innerHTML=`
   <div class="l"><span>Base de tributação</span><span>${kz(base)}</span></div>
   <div class="l"><span>Taxa aplicável</span><span>${(taxa*100).toString().replace('.',',')}%</span></div>
   <div class="big"><span>IRT anual</span><b>${kz(imp)}</b></div>
   <div class="l" style="margin-top:10px"><span>Equivalente mensal</span><span>${kz(imp/12)}</span></div>
   <div class="l"><span>Rendimento após imposto</span><span>${kz(base-imp)}</span></div>
   <div class="nota" style="margin-top:10px">${nota}</div>`;
  usouSim(10);
}
moeda(document.getElementById('s10r'),sim10);document.getElementById('s10g').onchange=sim10;sim10();

/* 11 — atraso */
function sim11(){
  const i=num(document.getElementById('s11i')),m=num(document.getElementById('s11m')),
        t=num(document.getElementById('s11t'))/100,esp=document.getElementById('s11e').value==='1';
  const meses=Math.min(m,60);
  let juros=i*t*meses;
  const bruto=juros;
  if(esp)juros=juros*.7;
  document.getElementById('s11res').innerHTML=`
   <div class="l"><span>Imposto em falta</span><span>${kz(i)}</span></div>
   <div class="l"><span>Meses considerados${m>60?' (limitado a 60)':''}</span><span>${meses}</span></div>
   <div class="l"><span>Juros calculados</span><span>${kz(bruto)}</span></div>
   ${esp?`<div class="l"><span>Redução de 30% por regularização espontânea em 15 dias</span><span>− ${kz(bruto*.3)}</span></div>`:''}
   <div class="l"><span>Juros devidos</span><span>${kz(juros)}</span></div>
   <div class="big"><span>Total estimado, antes de multa</span><b>${kz(i+juros)}</b></div>
   <div class="l" style="margin-top:10px"><span>Agravamento sobre o imposto original</span><span>+ ${i?((juros/i)*100).toFixed(1).replace('.',','):'0'}%</span></div>
   <div class="nota" style="margin-top:10px">Acresce a multa prevista no regime sancionatório, que varia com a natureza da infracção. No IRT retido e não entregue, o OGE 2026 reduziu a multa para o valor do imposto em falta, em vez do dobro, sem prejuízo de procedimento criminal em caso de crime tributário.</div>`;
  usouSim(11);
}
['s11m','s11t'].forEach(id=>document.getElementById(id).addEventListener('input',sim11));
document.getElementById('s11e').onchange=sim11;
moeda(document.getElementById('s11i'),sim11);sim11();

/* 12 — regime geral vs simplificado */
function sim12(){
  const v=num(document.getElementById('s12v')),c=num(document.getElementById('s12c'));
  const ivaC=c*.14;
  const geral=v*.14-ivaC;
  const simplIva=v*.07-ivaC*.10;
  const custoII=ivaC*.90*.25;
  const simplEfectivo=simplIva-custoII;
  const melhor=geral<=simplEfectivo?'Regime Geral':'Regime Simplificado';
  document.getElementById('s12res').innerHTML=`
   <div class="l"><span>IVA suportado nas compras</span><span>${kz(ivaC)}</span></div>
   <div class="l"><span><b>Regime Geral</b> — 14% liquidados menos IVA dedutível integral</span><span>${kz(geral)}</span></div>
   <div class="l"><span><b>Regime Simplificado</b> — 7% do volume recebido menos 10% do IVA suportado</span><span>${kz(simplIva)}</span></div>
   <div class="l"><span>Poupança em Imposto Industrial pelos 90% que viram custo (a 25%)</span><span>− ${kz(custoII)}</span></div>
   <div class="l"><span>Custo líquido no Regime Simplificado</span><span>${kz(simplEfectivo)}</span></div>
   <div class="big"><span>Enquadramento menos oneroso</span><b style="font-size:22px">${melhor}</b></div>
   <div class="l" style="margin-top:10px"><span>Diferença anual</span><span>${kz(Math.abs(geral-simplEfectivo))}</span></div>
   <div class="nota" style="margin-top:10px">O enquadramento não é opcional: resulta dos limiares legais de volume de negócios. Esta comparação serve para antecipar o impacto de atravessar um limiar, não para escolher regime.</div>`;
  usouSim(12);
}
['s12v','s12c'].forEach(id=>moeda(document.getElementById(id),sim12));sim12();

/* 14 — pagamento ao exterior */
function sim14(){
  const v=num(document.getElementById('s14v')),
        r=parseFloat(document.getElementById('s14n').value)/100,
        c=parseFloat(document.getElementById('s14q').value)/100,
        ded=document.getElementById('s14d').value==='1';
  const ret=v*r,transf=v-ret,ceoc=transf*c,iva=v*.14,ivaCusto=ded?0:iva;
  const total=v+ceoc+ivaCusto;
  document.getElementById('s14res').innerHTML=`
   <div class="l"><span>Valor do contrato</span><span>${kz(v)}</span></div>
   <div class="l"><span>Retenção na fonte (${(r*100).toFixed(1).replace('.',',')}%)</span><span>${kz(ret)}</span></div>
   <div class="l"><span>Montante transferido para o exterior</span><span>${kz(transf)}</span></div>
   <div class="l"><span>CEOC sobre a transferência (${(c*100).toFixed(1).replace('.',',')}%)</span><span>+ ${kz(ceoc)}</span></div>
   <div class="l"><span>IVA autoliquidado (14%)</span><span>${ded?'neutro — liquidado e deduzido':'+ '+kz(iva)}</span></div>
   <div class="big"><span>Custo efectivo</span><b>${kz(total)}</b></div>
   <div class="l" style="margin-top:10px"><span>Agravamento sobre o valor do contrato</span><span>+ ${v?((total/v-1)*100).toFixed(1).replace('.',','):'0'}%</span></div>
   <div class="l"><span>Se o preço for líquido garantido, o bruto sobe para</span><span>${r<1?kz(v/(1-r)):'—'}</span></div>`;
  usouSim(14);
}
moeda(document.getElementById('s14v'),sim14);
['s14n','s14q','s14d'].forEach(id=>document.getElementById(id).onchange=sim14);sim14();

/* 13 — apuramento fiscal completo */
function sim13(){
  const g=id=>num(document.getElementById(id));
  const r=g('s13r'),a=g('s13a'),b=g('s13b'),c=g('s13c'),d=g('s13d'),e=g('s13e'),f=g('s13f'),h=g('s13g');
  const acr=a+b+c+d,lt=Math.max(0,r+acr-e),imp=lt*.25,saldo=imp-f-h;
  const perm=a+b,temp=c+d;
  document.getElementById('s13res').innerHTML=`
   <div class="l"><span>Resultado líquido do exercício</span><span>${kz(r)}</span></div>
   <div class="l"><span>Acréscimos — diferenças permanentes</span><span>+ ${kz(perm)}</span></div>
   <div class="l"><span>Acréscimos — diferenças temporárias</span><span>+ ${kz(temp)}</span></div>
   <div class="l"><span>Dedução de prejuízos fiscais</span><span>− ${kz(e)}</span></div>
   <div class="l"><span><b>Lucro tributável</b></span><span><b>${kz(lt)}</b></span></div>
   <div class="l"><span>Imposto Industrial a 25%</span><span>${kz(imp)}</span></div>
   <div class="l"><span>Retenções de 6,5% sofridas</span><span>− ${kz(f)}</span></div>
   <div class="l"><span>Pagamento provisório de Agosto</span><span>− ${kz(h)}</span></div>
   <div class="big"><span>${saldo>=0?'Saldo a pagar com a Modelo 1':'Crédito a reportar ou reembolsar'}</span><b style="color:${saldo>=0?'var(--selo)':'var(--kwanza)'}">${kz(Math.abs(saldo))}</b></div>
   <div class="l" style="margin-top:10px"><span>Custo fiscal das diferenças permanentes</span><span>${kz(perm*.25)}</span></div>
   <div class="l"><span>Activo por imposto diferido gerado pelas temporárias</span><span>${kz(temp*.25)}</span></div>
   <div class="l"><span>Taxa efectiva sobre o resultado contabilístico</span><span>${r?((imp/r)*100).toFixed(1).replace('.',',')+'%':'—'}</span></div>`;
  usouSim(13);
}
['s13r','s13a','s13b','s13c','s13d','s13e','s13f','s13g'].forEach(id=>moeda(document.getElementById(id),sim13));sim13();

carregar();
