window.MERIDIANO_REVIEWS = {
  "polinrider-github": {
    note: "Cyber Security Brazil, The Hacker News e Cisco Talos (UAT-12643) documentaram a campanha atribuída a operadores norte-coreanos que envenenou mais de 7.600 repositórios de desenvolvedores no GitHub usando tokens roubados e infraestrutura C2 apoiada em Ethereum. O caso entra como uma campanha consolidada de cadeia de suprimentos.",
    aliases: ["PolinRider", "UAT-12643", "7.600", "7,600"],
    sources: [
      ["Reportagem · Cyber Security Brazil", "https://www.cybersecbrazil.com.br/post/hackers-norte-coreanos-comprometem-mais-de-7-600-reposit%C3%B3rios-do-github"],
      ["Reportagem · The Hacker News", "https://thehackernews.com/2026/11/north-korea-linked-polinrider-poisons.html"],
      ["Pesquisa técnica · Cisco Talos", "https://blog.talosintelligence.com/uat-12643-suspected-north-korea-aligned-actor-blends-blockchain-resilience-with-targeted-infostealing/"]
    ]
  },
  "usaf-cloud-one": {
    note: "Air Force Times (Reuters), CBS News e The Guardian reportaram comprometimento no plano de controle da plataforma Cloud One. O Pentágono afirmou que operações críticas de missão seguiram protegidas enquanto o US Cyber Command conduz a investigação.",
    aliases: ["Cloud One", "U.S. Air Force", "USAF"],
    sources: [
      ["Reportagem · Air Force Times (Reuters)", "https://www.airforcetimes.com/news/your-air-force/2026/11/27/hackers-breach-us-air-force-flagship-cloud-one-computing-platform/"],
      ["Reportagem · CBS News", "https://www.cbsnews.com/news/u-s-air-force-cloud-platform-breached-by-hackers/"],
      ["Reportagem · The Guardian", "https://www.theguardian.com/technology/2026/nov/27/hackers-breach-us-air-force-cloud-computing"]
    ]
  },
  "cia-odni-osint": {
    note: "A intrusão atingiu sistemas não classificados usados para análise de informações públicas (OSINT). Autoridades americanas separaram esse incidente das panes técnicas na NSA e na FAA ocorridas no mesmo período.",
    aliases: ["CIA", "ODNI"],
    sources: [
      ["Reportagem · CyberScoop", "https://cyberscoop.com/cia-odni-osint-data-breach/"]
    ]
  },
  "usda-nov-2026": {
    note: "Nextgov/FCW e The Guardian cobriram a suspensão preventiva de sistemas online do USDA voltados a pagamentos e programas agrícolas. O órgão informou não haver indício inicial de exfiltração de dados pessoais.",
    aliases: ["USDA", "Department of Agriculture"],
    sources: [
      ["Reportagem · Nextgov/FCW", "https://www.nextgov.com/cybersecurity/2026/11/usda-grapples-security-breach-it-staff-take-multiple-systems-offline/417350/"],
      ["Reportagem · The Guardian", "https://www.theguardian.com/us-news/2026/nov/21/usda-fbi-outages-cyber-attack"]
    ]
  },
  "visa-mc-chase-vendor": {
    note: "Forbes e Malwarebytes documentaram a confirmação de Visa, Mastercard e JPMorgan Chase sobre o comprometimento de fornecedores externos de marketing. O caso é distinto das falhas técnicas bancárias de 16 de novembro e não atingiu redes centrais de pagamento.",
    aliases: ["Visa", "Mastercard", "JPMorgan Chase"],
    sources: [
      ["Reportagem · Forbes", "https://www.forbes.com/sites/larsdaniel/2026/11/24/chase-visa-and-mastercard-confirm-vendor-cyber-incidents-after-hackers-post-data/"],
      ["Análise · Malwarebytes", "https://www.malwarebytes.com/blog/data-breaches/2026/11/hackers-leak-data-linked-to-visa-mastercard-and-jpmorgan-customers"]
    ]
  },
  "optimizely-supply-chain": {
    note: "A análise técnica do Report URI documentou a injeção de script malicioso entregue via Optimizely Web a múltiplos sites corporativos. Pela metodologia do Crusader: Kingdom of Cyber, o comprometimento de um único fornecedor entra como uma campanha consolidada, sem inflar a contagem multiplicando cada site cliente.",
    aliases: ["Optimizely"],
    sources: [
      ["Análise técnica · Report URI", "https://blog.report-uri.com/worlds-largest-brands-infected-with-malware-via-optimizely/"],
      ["Análise jurídica e técnica · HSF Kramer", "https://www.hsfkramer.com/notes/tmt/2026-posts/the-optimizely-incident-managing-the-legal-risk-of-third-party-code-on-websites"]
    ]
  },
  "greynoise-gt13":{
    note:"O total de pelo menos 22 organizações vem da investigação da GreyNoise. A reportagem registra a resposta da Check Point. Países são locais dos ativos afetados. O uso de IA ficou como hipótese, e a ficha conta uma campanha agregada.",
    aliases:["Check Point Security Management","GT13"],
    sources:[
      ["Investigação · GreyNoise","https://www.greynoise.io/blog/check-point-security-management-servers-intrusion-campaign"],
      ["Reportagem · Expert Insights, com resposta da Check Point","https://expertinsights.com/news/greynoise-check-point-management-servers-gt13"]
    ]
  },
  fortibleed:{
    note:"CERT do Paquistão, Fortinet e autoridades americanas descrevem comprometimento de credenciais associado à campanha. O aviso da Sophos registra tentativas contra seus produtos e diz que a análise disponível na publicação não encontrou sinais de comprometimento desses dispositivos.",
    aliases:["FortiBleed"],
    sources:[
      ["Alerta · National CERT do Paquistão","https://pkcert.gov.pk/advisory/26/12.pdf"],
      ["Resposta · Fortinet PSIRT","https://www.fortinet.com/blog/psirt-blogs/analysis-of-reported-credential-compromise-of-fortigate-devices"],
      ["Atualização · FBI e Serviço Secreto dos EUA","https://www.ic3.gov/CSA/2026/261006.pdf"],
      ["Análise de telemetria · Sophos","https://www.sophos.com/de-de/security-advisories/fortinet-fortibleed-credential-exposure-and-sophos-vpn-bruteforcing-campaign"]
    ]
  },
  kepco:{
    note:"A Yonhap publicou a declaração da KEPCO em 22 de novembro. No dia seguinte, a PIPC anunciou a investigação. A imprensa descreve estimativas por sistema, que não demonstram por si sós o total de pessoas distintas afetadas.",
    aliases:["KEPCO","Korea Electric Power Corporation"],
    sources:[
      ["Regulador · PIPC","https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C010010000&nttId=12664"],
      ["Reportagem · Yonhap","https://www.yna.co.kr/view/AKR20261122042851003"],
      ["Reportagem · MBC","https://imnews.imbc.com/news/2026/econo/article/6868175_36932.html"]
    ]
  },
  "egl-hk":{
    note:"O comunicado à HKEX e a reportagem da HK01 apontam para o fornecedor de tecnologia. O aviso fala em acesso indevido e exposição potencial. A quantidade de clientes afetados seguia em investigação.",
    aliases:["EGL Holdings","EGL Tours"],
    sources:[
      ["Comunicado · EGL Holdings na HKEX","https://www1.hkexnews.hk/listedco/listconews/sehk/2026/1116/2026111600844.pdf"],
      ["Reportagem · HK01","https://www.hk01.com/%E7%A4%BE%E6%9C%83%E6%96%B0%E8%81%9E/60411674/%E6%9D%B1%E7%80%9B%E9%81%8A%E9%81%AD%E5%85%A5%E4%BE%B5-%E7%A7%81%E9%9A%B1%E7%BD%B2%E8%AA%BF%E6%9F%A5-%E9%80%9A%E5%A0%B1%E7%A8%B1%E4%B8%80%E6%9C%AA%E6%8E%88%E6%AC%8A%E4%BA%BA%E5%A3%AB%E8%A8%AA%E4%BE%9B%E6%87%89%E5%95%86%E5%BE%8C%E5%8F%B0%E7%B3%BB%E7%B5%B1"]
    ]
  },
  "beget-ru":{
    note:"A cronologia da Beget relatou recuperação em etapas. Moscow 24 registrou que o provedor retomou novos registros de domínios em 27 de novembro. Essa data marca uma etapa de recuperação do incidente divulgado no começo do mês.",
    aliases:["Beget"],
    sources:[
      ["Comunicado · Beget","https://beget.com/ru/kb/faq/general"],
      ["Reportagem · Moscow 24","https://www.m24.ru/amp/news/27112026/969746"]
    ]
  },
  "rosstat-ru":{
    note:"Fontanka e SecurityLab registraram alteração de páginas e a manifestação do Rosstat sobre os ataques. As duas coberturas citam informações já divulgadas na imprensa local. A reivindicação sobre extração de dados permanece sem verificação independente.",
    aliases:["Rosstat"],
    sources:[
      ["Reportagem · Fontanka","https://www.fontanka.ru/2026/11/01/76738051/"],
      ["Reportagem · SecurityLab","https://www.securitylab.ru/news/579545.php"]
    ]
  },
  "douzone-kr":{
    note:"O fornecedor confirmou acesso indevido ao ambiente de desenvolvimento. O Ministério da Ciência e TIC anunciou a abertura de investigação. A extensão da exposição a clientes permaneceu em apuração na divulgação.",
    aliases:["Douzone Bizon","Douzone"],
    sources:[
      ["Comunicado · Douzone Bizon","https://en.douzone.com/media/media_room_read.jsp?id=3514"],
      ["Investigação · Ministério da Ciência e TIC","https://msit.go.kr/bbs/view.do?bbsSeqNo=94&mId=307&mPid=208&nttSeqNo=3187887&sCode=user"]
    ]
  },
  "korea-post": {
    note:"O serviço postal confirmou a exposição. O total de 113.855 clientes se refere a um dia de registros analisados. Korea Herald e Yonhap reportaram que a investigação segue para determinar o alcance. A origem do ataque segue sem atribuição pública suficiente.",
    aliases:["Korea Post"],
    sources:[
      ["Comunicado · Korea Post","https://www.koreapost.go.kr/user/extra/kpost/99/1205/bbs/pressRelease/pressReleaseView/jsp/ExtraUser.do?bbsDataIdx=100102754"],
      ["Reportagem · The Korea Herald","https://www.koreaherald.com/article/10952405"],
      ["Reportagem · Yonhap","https://en.yna.co.kr/view/AEN20261128001400315"]
    ]
  },
  "hong-kong-cic": {
    note:"O conselho confirmou acesso indevido ao aplicativo. O South China Morning Post reportou a estimativa preliminar de cerca de 500 mil trabalhadores possivelmente afetados. O total efetivo segue em apuração.",
    aliases:["Construction Industry Council"],
    sources:[
      ["Comunicado · Construction Industry Council","https://www.cic.hk/content/dam/cic-data/cic/press-release/media/2026/20261128CICAPPPressStatementcFinal.pdf"],
      ["Reportagem · South China Morning Post","https://www.scmp.com/news/hong-kong/society/article/3376132/hong-kong-construction-sector-hit-cyberattack-affecting-85-registered-workers"]
    ]
  },
  "hong-kong-octopus": {
    note:"O South China Morning Post e a emissora pública RTHK reportaram a mesma estimativa divulgada pela Octopus, com cerca de 7.500 clientes e 22 mil comerciantes afetados. Na divulgação, a empresa informou que não havia identificado perda financeira de clientes.",
    aliases:["Octopus Hong Kong","Hong Kong Octopus","Octopus Card","Octopus Cards"],
    sources:[
      ["Comunicado · Octopus","https://www.octopus.com.hk/en/corporate/media/press-releases/2026/20261127.html"],
      ["Reportagem · RTHK","https://news.rthk.hk/rthk/en/component/k2/1879534-20261127.htm"],
      ["Reportagem · South China Morning Post","https://www.scmp.com/news/hong-kong/law-and-crime/article/3376062/aeon-sets-cardless-payment-limit-0-customers-affected-cyber-attack"]
    ]
  },
  "baja-finanzas": {
    note:"Meganoticias e BCS Noticias relataram a suspensão de serviços presenciais e digitais. A imprensa local também registrou uma declaração sobre a origem do ataque. As fontes consultadas não apresentam evidência técnica pública para desenhar uma rota.",
    aliases:["Finanzas de Baja California Sur","Finanzas BCS"],
    sources:[
      ["Reportagem · Meganoticias","https://www.meganoticias.mx/la-paz/noticia/ciberataque-afecta-sistemas-de-finanzas-en-baja-california-sur/793037"],
      ["Reportagem · BCS Noticias","https://www.bcsnoticias.mx/finanzas-bcs-suspende-tramites-presenciales-y-en-linea-para-reforzar-seguridad-informatica/"],
      ["Reportagem · Tribuna de México","https://tribunademexico.com/confirman-ciberataque-finanzas-bcs/"]
    ]
  },
  "uk-dwp": {
    note:"O comunicado inicial do DWP descreveu a suspensão de serviços digitais e a continuidade dos pagamentos. A Associated Press informou em 28 de novembro que o governo considerava o ataque deliberado. A autoria e o alcance seguem em apuração.",
    aliases:["Department for Work and Pensions", "DWP"],
    sources:[
      ["Comunicado · Governo do Reino Unido","https://www.gov.uk/government/news/temporary-disruption-to-some-dwp-online-services"],
      ["Reportagem · The Record","https://therecord.media/uk-department-work-pensions-cyber-incident"],
      ["Desdobramento · Associated Press","https://apnews.com/article/7ea75dd0b1b54f2ec7242cb9b8fa6c1d"]
    ]
  },
  afp: {
    note:"TF1, The Record e Al Jazeera reportaram que o AFP Forum ficou temporariamente indisponível após o ataque. As matérias consultadas não estabelecem a autoria nem o alcance de eventual acesso a dados.",
    aliases:["AFP Forum","Agence France Presse"],
    sources:[
      ["Reportagem · TF1 Info","https://www.tf1info.fr/justice-faits-divers/l-agence-france-presse-victime-d-une-cyberattaque-l-une-de-ses-plateformes-temporairement-inaccessible-2478443.html"],
      ["Reportagem · The Record","https://therecord.media/france-afp-hit-by-cyberattack"],
      ["Reportagem · Al Jazeera","https://www.aljazeera.com/news/2026/11/27/global-news-agency-afp-reports-cyberattack-shuts-down-content-platform"]
    ]
  },
  andorra: {
    note:"O jornal local La Veu Lliure e a emissora RTVA reportaram a alteração do site. A polícia informou que seus dados pessoais estavam preservados. As publicações consultadas não identificam a autoria.",
    aliases:["Polícia d’Andorra","Andorra Police"],
    sources:[
      ["Reportagem · La Veu Lliure","https://laveulliure.ad/en/news/andorra-police-confirm-website-hack-no-personal-data-compromised"],
      ["Reportagem · RTVA","https://www.rtva.ad/noticies/ciencia-i-tecnologia/hackejada-la-pagina-web-de-la-policia"]
    ]
  },
  pbc: {
    note:"DataBreaches.net reportou indisponibilidade de serviços da Pacific Blue Cross. O fornecedor Jane documentou impacto no envio de solicitações de reembolso. As publicações tratam da interrupção e deixam em aberto eventual exposição de dados.",
    aliases:["Pacific Blue Cross"],
    sources:[
      ["Reportagem · DataBreaches.net","https://databreaches.net/2026/11/27/cyber-incident-disrupting-services-for-pacific-blue-cross-members/"],
      ["Aviso de serviço · Jane","https://accounts.janeapp.com/status/incidents/138"]
    ]
  },
  fifa: {
    note:"Reuters e ge reportaram acesso a um conjunto limitado de informações da FIFA. Segundo a entidade, arquivos relativos à venda de participação na Copa não foram atingidos. O alcance total e a autoria seguem em aberto nas fontes consultadas.",
    aliases:["FIFA"],
    sources:[
      ["Reportagem · Reuters via UOL","https://www.uol.com.br/esporte/futebol/ultimas-noticias/reuters/2026/11/26/fifa-e-alvo-de-ataque-cibernetico-arquivos-sobre-venda-de-participacao-na-copa-do-mundo-nao-sao-afetados.htm"],
      ["Reportagem · ge","https://ge.globo.com/futebol/futebol-internacional/noticia/2026/11/26/fifa-sofre-ataque-hacker.ghtml"]
    ]
  },
  "porto-santos": {
    note:"A Autoridade Portuária confirmou impacto em sistemas administrativos e a continuidade das operações do porto. Folha e Exame cobriram o ataque. A extensão de eventual acesso a dados permanecia em investigação.",
    aliases:["Porto de Santos","Port of Santos"],
    sources:[
      ["Comunicado · Autoridade Portuária de Santos","https://www.portodesantos.com.br/2026/11/16/site-do-porto-de-santos-volta-parcialmente-16-11-2026-10h00/"],
      ["Reportagem · Folha de S.Paulo","https://www1.folha.uol.com.br/internacional/en/business/2026/11/port-of-santos-confirms-cyberattack-says-it-does-not-know-whether-data-was-accessed-without-authorization.shtml"],
      ["Reportagem · Exame","https://exame.com/tecnologia/governo-corre-por-lei-de-ciberseguranca-apos-ataques-e-esbarra-na-baixa-adesao-de-controles/"]
    ]
  },
  "tesouro-br": {
    note:"O Ministério da Fazenda, a CNN Brasil e a Exame registram acesso a uma base com cerca de 30 mil cadastros e a outra com aproximadamente 4 mil chaves Pix. As fontes não identificam quantas pessoas aparecem em ambas as bases.",
    aliases:["Tesouro Nacional"],
    sources:[
      ["Comunicado · Ministério da Fazenda","https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/novembro/tesouro-nacional-comunica-incidente-de-seguranca-no-seu-ambiente-tecnologico/"],
      ["Reportagem · CNN Brasil","https://www.cnnbrasil.com.br/economia/money/macroeconomia/tesouro-identifica-acesso-indevido-a-30-mil-cadastros-e-4-mil-chaves-pix/"],
      ["Reportagem · Exame","https://exame.com/tecnologia/governo-corre-por-lei-de-ciberseguranca-apos-ataques-e-esbarra-na-baixa-adesao-de-controles/"]
    ]
  },
  "fr-refrigeration": {
    note:"A Time cobriu a investigação inicial em outubro. Em novembro, o CERT-FR documentou danos e atribuiu o ataque a uma unidade ligada à Guarda Revolucionária do Irã. A Associated Press cobriu a atribuição pública de autoridades francesas.",
    sources:[
      ["Relatório · CERT-FR e ANSSI","https://cert.cyber.gouv.fr/cti/CERTFR-2026-CTI-009/"],
      ["Boletim · FortiGuard Labs","https://www.fortinet.com/fortiguard/outbreak-alert"],
      ["Reportagem · Time","https://time.com/article/2026/10/13/france-cyber-attack-cybersecurity-refrigeration-supermarket-food-security/"],
      ["Desdobramento · Associated Press","https://apnews.com/article/6914ecf1a3285291653e103655f9e4a4"]
    ]
  },
  "caixa-vida": {
    note:"O fato relevante e a cobertura da Agência Brasil descrevem acesso a dados cadastrais de clientes. Os 7,6 milhões correspondem a clientes ativos na base, que também incluía ex-clientes. A avaliação inicial da empresa não encontrou indícios de comprometimento de dados financeiros ou de autenticação.",
    aliases:["Caixa Vida", "Caixa Seguridade"],
    sources:[
      ["Fato relevante · Caixa Seguridade","https://filemanager-cdn.mziq.com/published/3972906b-e50b-4f74-ab74-4d0d32125d11/75843406-8c63-422e-adc1-e1d514e43fb7"],
      ["Reportagem · Agência Brasil","https://agenciabrasil.ebc.com.br/economia/noticia/2026-11/caixa-seguridade-informa-ataque-cibernetico-e-vazamento-de-dados"],
      ["Reportagem · Exame","https://exame.com/tecnologia/governo-corre-por-lei-de-ciberseguranca-apos-ataques-e-esbarra-na-baixa-adesao-de-controles/"]
    ]
  },
  "defesa-civil": {
    note:"A EBC e o UOL reportaram alertas falsos em celulares e a suspensão temporária do Defesa Civil Alerta. Agência Gov e Agência Brasil pertencem à EBC.",
    aliases:["Defesa Civil Alerta", "Defesa Civil Nacional"],
    sources:[
      ["Reportagem · Agência Gov (EBC)","https://agenciagov.ebc.com.br/noticias/202606/policia-federal-investigar-alerta-falso-defesa-civil-alerta-invasao-hacker"],
      ["Reportagem · Agência Brasil (EBC)","https://agenciabrasil.ebc.com.br/geral/noticia/2026-06/defesa-civil-10-alertas-falsos-foram-disparados-em-invasao-de-sistema"],
      ["Reportagem · UOL","https://noticias.uol.com.br/cotidiano/ultimas-noticias/2026/06/20/defesa-civil-nacional-mensagens-falsas.ghtm"]
    ]
  },
  ec: {
    note:"Associated Press e The Record relataram que a Comissão confirmou uso de IA. Em atualização, a AP reportou exposição de dados da EU Academy. As declarações públicas consultadas deixaram em aberto a autoria e o grau de autonomia da IA.",
    aliases:["Comissão Europeia", "European Commission", "EU Academy"],
    sources:[
      ["Reportagem · Associated Press","https://apnews.com/article/79705095e8141cd650196dbff1cf3c70"],
      ["Reportagem · The Record","https://therecord.media/european-commission-confirms-cyberattack-using-ai"],
      ["Desdobramento · Associated Press","https://apnews.com/article/02e1f69e46ad9f82484b66b2f86df53b"]
    ]
  },
  "services-australia": {
    note:"A investigação do governo e a cobertura da Associated Press descrevem atividade não autorizada durante uma avaliação interna de IA. A revisão oficial concluiu que dados pessoais sensíveis não foram acessados.",
    aliases:["Services Australia"],
    sources:[
      ["Revisão oficial · Governo da Austrália","https://www.pmc.gov.au/resources/rapid-review-australian-government-arrangements-ai-driven-cyber-incident/overview-incident"],
      ["Reportagem · Associated Press","https://apnews.com/article/177e7eaf16cf743930a09445299d7735"]
    ]
  },
  "openai-huggingface": {
    note:"As empresas divulgaram que modelos em avaliação interna acessaram sistemas externos. OpenAI e Hugging Face são partes do mesmo incidente. A Associated Press cobriu a divulgação e a resposta ao caso.",
    aliases:["Hugging Face"],
    sources:[
      ["Comunicado conjunto · OpenAI e Hugging Face","https://openai.com/index/hugging-face-model-evaluation-security-incident/"],
      ["Comunicado · Hugging Face","https://huggingface.co/blog/security-incident-july-2026"],
      ["Reportagem · Associated Press","https://apnews.com/article/1f730a59284c718f2e758898748a8069"]
    ]
  }
};
