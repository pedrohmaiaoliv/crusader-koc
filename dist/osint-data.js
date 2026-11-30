window.MERIDIANO_OSINT = {
  regions:{BR:"Brasil",CN:"China continental",HK:"Hong Kong",JP:"Japão",RU:"Rússia",KR:"Coreia do Sul",IN:"Índia",PK:"Paquistão",IL:"Israel",US:"Estados Unidos"},
  types:{incident:"Incidente documentado",campaign:"Campanha observada",review:"Em apuração",stats:"Estatísticas",bulletin:"Boletim e contexto",directory:"Base para pesquisa"},
  entries:[
    {
      region:"JP",type:"incident",date:"2026-11-25",incidentId:"mext-jp",title:"Ministério da Educação do Japão investiga dados de fornecedores",
      summary:"O órgão confirmou intrusão no sistema de compras e descreveu os dados possivelmente expostos.",
      links:[["Ministério da Educação · comunicado","https://www.mext.go.jp/a_menu/mext_00012.html","Japonês"]]
    },
    {
      region:"JP",type:"incident",date:"2026-11-24",incidentId:"keio-jp",title:"Ferroviária Keio divulga resultado da investigação de ransomware",
      summary:"A atualização de novembro confirma exposição de dados no mesmo incidente divulgado em setembro.",
      links:[["Keio · comunicado inicial","https://www.keio.co.jp/news/update/announce/nr260926v13404/","Japonês"],["Keio · resultado da investigação","https://www.keio.co.jp/news/update/news_release/news_release2026/pdf/nr20261124_newsrelease.pdf","Japonês · PDF"]]
    },
    {
      region:"JP",type:"incident",date:"2026-11-20",incidentId:"mcdonalds-jp",title:"McDonald's divulga acesso indevido a dados do aplicativo no Japão",
      summary:"A empresa informa o escopo das informações acessadas e o envio de notificação ao regulador.",
      links:[["McDonald's Japão · comunicado","https://www.mcdonalds.co.jp/company/info/261120a/","Japonês"]]
    },
    {
      region:"BR",type:"incident",date:"2026-11-19",incidentId:"bc-saude-br",title:"BC Saúde comunica incidente a prestadores",
      summary:"O Banco Central informa as datas do acesso indevido e das mensagens fraudulentas posteriores.",
      links:[["BC Saúde · aviso a prestadores","https://www.bcb.gov.br/content/acessoinformacao/bcsaude_prestador_comunicados/19_11_2026_Comunicado_importante_do_BC_Saude.pdf","Português · PDF"]]
    },
    {
      region:"US",type:"campaign",date:"2026-11-23",incidentId:"greynoise-gt13",title:"GreyNoise documenta comprometimento em servidores de gestão Check Point",
      summary:"A pesquisa aponta pelo menos 22 organizações com ativos em 17 países e territórios. A Check Point respondeu à imprensa. A participação de IA é hipótese e a localização dos ativos afetados não estabelece autoria.",
      links:[["GreyNoise · investigação da campanha GT13","https://www.greynoise.io/blog/check-point-security-management-servers-intrusion-campaign","Inglês"],["Expert Insights · resposta da Check Point","https://expertinsights.com/news/greynoise-check-point-management-servers-gt13","Inglês"]]
    },
    {
      region:"US",type:"campaign",date:"2026-11-20",incidentId:"unit42-com",title:"Palo Alto Networks descreve investigações de roubo de dados e extorsão",
      summary:"A equipe Unit 42 relata ocorrências investigadas em setores como saúde e finanças e distingue telemetria de alvos de dados coletados em resposta a incidentes.",
      links:[["Palo Alto Networks · relatório da Unit 42","https://unit42.paloaltonetworks.com/com-affiliate-vishing-attacks/","Inglês"]]
    },
    {
      region:"US",type:"bulletin",date:"2026-11-18",incidentId:"fr-refrigeration",title:"FortiGuard cruza registros de ataques a sistemas de refrigeração",
      summary:"O boletim complementa a ficha dos incidentes na França. O fornecedor descreve uma onda posterior em outros países europeus e deixa em aberto um vínculo entre as duas.",
      links:[["FortiGuard Labs · boletins de surtos","https://www.fortinet.com/fortiguard/outbreak-alert","Inglês"],["CERT-FR · atribuição sobre o caso francês","https://cert.cyber.gouv.fr/cti/CERTFR-2026-CTI-009/","Francês"]]
    },
    {
      region:"IL",type:"campaign",date:"2026-11-12",incidentId:"checkpoint-gateway",title:"Check Point relata intrusão em gateway de acesso remoto",
      summary:"O fabricante investigou um comprometimento e registrou tentativas contra organizações israelenses. A origem da operação ainda não pôde ser atribuída com confiança.",
      links:[["Check Point Research · investigação","https://research.checkpoint.com/2026/php2shell-exploitation-on-check-point-gateway/","Inglês"]]
    },
    {
      region:"US",type:"campaign",date:"2026-09-09",incidentId:"cisco-fmc",title:"Cisco Talos documenta intrusões em instâncias de gestão de firewall",
      summary:"A equipe descreve três grupos de atividade observada após o acesso aos sistemas. O radar consolida essas observações numa ficha. O relatório não individualiza localização ou organizações afetadas.",
      links:[["Cisco Talos · relatório Secure Firewall Management Center","https://blog.talosintelligence.com/fmc-ongoing-exploitation/","Inglês"]]
    },
    {
      region:"US",type:"campaign",date:"2026-08-04",incidentId:"quickfox-fortinet",title:"FortiGuard documenta comprometimento da cadeia de fornecimento da QuickFox",
      summary:"A pesquisa identificou vítimas e registrou a remoção de componentes maliciosos pelo fornecedor. A base de usuários inclui pessoas chinesas no exterior, e o relatório não identifica o país de cada ativo comprometido.",
      links:[["Fortinet · investigação FortiGuard Labs","https://www.fortinet.com/blog/threat-research/quickfox-supply-chain-attack-used-to-deploy-fdmtp-implant","Inglês"]]
    },
    {
      region:"PK",type:"campaign",date:"2026-06-18",incidentId:"fortibleed",title:"FortiBleed em alertas do CERT, da Fortinet e de outros fabricantes",
      summary:"Os documentos descrevem o comprometimento de credenciais de equipamentos FortiGate. A Sophos informou ter observado tentativas e relatou ausência de sinais de comprometimento em seus aparelhos na análise publicada.",
      links:[["National CERT do Paquistão · aviso","https://pkcert.gov.pk/advisory/26/12.pdf","Inglês · PDF"],["Fortinet PSIRT · análise","https://www.fortinet.com/blog/psirt-blogs/analysis-of-reported-credential-compromise-of-fortigate-devices","Inglês"],["FBI e Serviço Secreto dos EUA · atualização","https://www.ic3.gov/CSA/2026/261006.pdf","Inglês · PDF"],["Sophos · observações sobre seus dispositivos","https://www.sophos.com/de-de/security-advisories/fortinet-fortibleed-credential-exposure-and-sophos-vpn-bruteforcing-campaign","Inglês"]]
    },
    {
      region:"KR",type:"stats",date:"2026-11-27",title:"Coreia do Sul recebeu 1.019 notificações de vazamento até outubro",
      summary:"A autoridade de privacidade registrou 748 notificações no setor privado e 271 no público. A série inclui diferentes causas, como falhas humanas e ataques, e conta notificações.",
      links:[["PIPC · balanço oficial","https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&nttId=12674","Coreano"],["Korea.kr · síntese governamental","https://www.korea.kr/news/policyNewsView.do?newsId=148976669","Coreano"]]
    },
    {
      region:"RU",type:"incident",date:"2026-11-27",incidentId:"beget-ru",title:"Beget documenta a recuperação de serviços após ataque",
      summary:"O provedor publicou uma cronologia de contenção e restauração desde o incidente da noite de 1 para 2 de novembro. A imprensa local registrou a retomada de novos registros de domínio em 27 de novembro.",
      links:[["Beget · cronologia e perguntas frequentes","https://beget.com/ru/kb/faq/general","Russo"],["Moscow 24 · retomada dos registros","https://www.m24.ru/amp/news/27112026/969746","Russo"]]
    },
    {
      region:"IN",type:"review",date:"2026-11-23",title:"Persistent Systems registra suspeita em fornecedor jurídico",
      summary:"Em comunicado às bolsas indianas, a empresa informou que documentos de imigração de funcionários podem ter sido expostos em um escritório terceirizado dos EUA. Nome do fornecedor, extensão e resultado da apuração seguem em aberto.",
      links:[["Persistent Systems · comunicado na NSE","https://nsearchives.nseindia.com/corporate/PERSISTENTUSER1_23112026074246_CompanyStatementforexchangesreleaseNov232026Signed.pdf","Inglês · PDF"]]
    },
    {
      region:"IN",type:"review",date:"2026-11-23",title:"L&T Technology Services avalia alegação de incidente",
      summary:"A empresa disse à bolsa que estava apurando relatos sobre possível extração de dados. Informou que as operações continuavam normais. O comunicado confirma a apuração.",
      links:[["L&T Technology Services · esclarecimento na NSE","https://nsearchives.nseindia.com/corporate/LTTS_23112026125625_CyberClarification23112026sd.pdf","Inglês · PDF"]]
    },
    {
      region:"KR",type:"incident",date:"2026-11-23",incidentId:"kepco",title:"PIPC abre investigação sobre vazamento na KEPCO",
      summary:"O regulador confirma que recebeu a notificação sobre o portal de clientes HanJeon ON e o sistema de compras SRM. Yonhap registrou a declaração da empresa e as estimativas por sistema.",
      links:[["PIPC · abertura da investigação","https://pipc.go.kr/np/cop/bbs/selectBoardArticle.do?bbsId=BS074&mCode=C010010000&nttId=12664","Coreano"],["Yonhap · reportagem sobre a divulgação","https://www.yna.co.kr/view/AKR20261122042851003","Coreano"],["MBC · resposta da empresa","https://imnews.imbc.com/news/2026/econo/article/6868175_36932.html","Coreano"]]
    },
    {
      region:"IN",type:"bulletin",date:"2026-11-20",title:"CERT-In descreve abuso de processos de pagamento e uso de agentes de IA",
      summary:"O boletim descreve transações irregulares observadas em fornecedores e, em análises distintas, ataques com ferramentas baseadas em agentes de IA. O documento reúne observações por setor sem identificar todas as vítimas ou vincular a IA a cada caso de pagamento.",
      links:[["CERT-In · boletim CIAD-2026-0062","https://cert-in.org.in/s2cMainServlet?VLCODE=CIAD-2026-0062&pageid=PUBVLNOTES02","Inglês"]]
    },
    {
      region:"HK",type:"incident",date:"2026-11-19",incidentId:"onedegree-hk",title:"OneDegree confirma incidente com dados de clientes",
      summary:"A seguradora informou que encontrou atividade suspeita em 16 de novembro e depois confirmou acesso malicioso. O aviso descreve a avaliação preliminar de dados afetados.",
      links:[["OneDegree · aviso aos clientes","https://www.onedegree.hk/zh-hk/news/data_security_alert","Chinês tradicional"]]
    },
    {
      region:"HK",type:"incident",date:"2026-11-16",incidentId:"egl-hk",title:"EGL Holdings identifica incidente em fornecedor de tecnologia",
      summary:"A operadora de viagens informou à bolsa que o fornecedor relatou acesso indevido. A imprensa acompanhou a investigação local. O total de clientes afetados seguia em verificação.",
      links:[["EGL Holdings · comunicado na HKEX","https://www.hkexnews.hk/listedco/listconews/sehk/2026/1116/2026111600845_c.pdf","Chinês tradicional · PDF"],["HK01 · reportagem sobre o caso","https://www.hk01.com/%E7%A4%BE%E6%9C%83%E6%96%B0%E8%81%9E/60411674/%E6%9D%B1%E7%80%9B%E9%81%8A%E9%81%AD%E5%85%A5%E4%BE%B5-%E7%A7%81%E9%9A%B1%E7%BD%B2%E8%AA%BF%E6%9F%A5-%E9%80%9A%E5%A0%B1%E7%A8%B1%E4%B8%80%E6%9C%AA%E6%8E%88%E6%AC%8A%E4%BA%BA%E5%A3%AB%E8%A8%AA%E4%BE%9B%E6%87%89%E5%95%86%E5%BE%8C%E5%8F%B0%E7%B3%BB%E7%B5%B1","Chinês tradicional"]]
    },
    {
      region:"US",type:"incident",date:"2026-11-13",title:"Prism Medical Products aparece em notificações estaduais",
      summary:"A carta a Iowa documenta acesso não autorizado descoberto em outubro. Washington publicou outra notificação com o total de residentes daquele estado. Os documentos permitem confrontar datas e conferir o alcance dos números.",
      links:[["Procuradoria de Iowa · carta da empresa","https://www.iowaattorneygeneral.gov/media/cms/11132026_Prism_Medical_Products_LLC_161BF4179D2DB.pdf","Inglês · PDF"],["Procuradoria de Washington · registro","https://www.atg.wa.gov/data-breach-notifications","Inglês"]]
    },
    {
      region:"KR",type:"stats",date:"2026-11-05",title:"Regulador financeiro sul-coreano divulga 40 incidentes notificados",
      summary:"A FSC registrou 40 ocorrências reportadas por 37 organizações entre o fim de setembro e 3 de novembro. A discussão incluiu ameaças com IA. O comunicado não atribui os 40 registros à IA.",
      links:[["FSC · comunicado em coreano","https://www.fsc.go.kr/no010101/88086","Coreano"],["FSC · versão em inglês","https://www.fsc.go.kr/eng/pr010101/88092?curPage=1","Inglês"]]
    },
    {
      region:"IN",type:"incident",date:"2026-11-04",incidentId:"vedika-in",title:"Ata da Vedika Finance registra intrusão em plataforma de crédito",
      summary:"A ata publicada na bolsa descreve acesso indevido à VedikaOne entre 14 de outubro e 2 de novembro, com tentativas de desviar pagamentos. A empresa disse que recuperou os valores transferidos, sem perda líquida. O padrão pode ser comparado com o boletim do CERT-In, que não identifica essa empresa nem confirma uso de IA neste caso.",
      links:[["Vedika Finance · ata, item 10.14","https://nsearchives.nseindia.com/content/debt/WDM/VEDIKACREDIT_04112026170800_1014NSEComplianceunderRegulation501501d.pdf","Inglês · PDF"],["CERT-In · boletim sobre pagamentos","https://cert-in.org.in/s2cMainServlet?VLCODE=CIAD-2026-0062&pageid=PUBVLNOTES02","Inglês"]]
    },
    {
      region:"RU",type:"incident",date:"2026-11-01",incidentId:"rosstat-ru",title:"Rosstat confirma ataques e a extração alegada segue em disputa",
      summary:"Veículos russos relataram a alteração do site e citaram a confirmação oficial de ataques. O órgão disse que não identificou vazamento de dados protegidos. O volume divulgado pelos autores da reivindicação segue sem confirmação independente nas fontes consultadas.",
      links:[["Fontanka · reportagem local","https://www.fontanka.ru/2026/11/01/76738051/","Russo"],["SecurityLab · confirmação e alegação","https://www.securitylab.ru/news/579545.php","Russo"]]
    },
    {
      region:"IN",type:"incident",date:"2026-10-28",incidentId:"intellect-ca",title:"Intellect Design Arena informa comprometimento de conta em subsidiária canadense",
      summary:"O comunicado indiano descreve uso indevido de uma conta da subsidiária no Canadá para enviar instruções falsas de pagamento. A localização da sede e a da conta atingida aparecem separadas na ficha do radar.",
      links:[["Intellect Design Arena · comunicado na NSE","https://nsearchives.nseindia.com/corporate/INTELLECT_28102026162052_Cybersecurity_incident.pdf","Inglês · PDF"]]
    },
    {
      region:"KR",type:"incident",date:"2026-10-26",incidentId:"douzone-kr",title:"Douzone Bizon confirma acesso indevido a servidor",
      summary:"A empresa relatou acesso não autorizado ao ambiente de desenvolvimento e avisou clientes potencialmente afetados. O Ministério da Ciência e TIC divulgou a abertura de investigação.",
      links:[["Douzone Bizon · comunicado","https://en.douzone.com/media/media_room_read.jsp?id=3514","Coreano"],["MSIT · investigação","https://msit.go.kr/bbs/view.do?bbsSeqNo=94&mId=307&mPid=208&nttSeqNo=3187887&sCode=user","Coreano"]]
    },
    {
      region:"CN",type:"stats",date:"2026-10-19",title:"Guizhou publica monitoramento da internet industrial",
      summary:"O boletim provincial do MIIT descreve detecções em 559 empresas industriais em setembro de 2026 e traz exemplos técnicos anonimizados. A origem dos IPs observados indica o tráfego registrado e, sozinha, não identifica os autores.",
      links:[["MIIT Guizhou · boletim de setembro","https://gzca.miit.gov.cn/zwgk/wlxxaq/gztz/art/2026/art_17ca2299091b4837a86c97a0d80b137f.html","Chinês simplificado"],["MIIT Guizhou · série de boletins","https://gzca.miit.gov.cn/zwgk/wlxxaq/gztz/index.html","Chinês simplificado"]]
    },
    {
      region:"IN",type:"bulletin",date:"2026-10-15",title:"CERT-In relata incidentes envolvendo agentes de IA sob avaliação",
      summary:"O centro indiano descreve categorias de atividades não autorizadas observadas em avaliações e campanhas distintas observadas em entidades indianas. Parte das organizações afetadas não foi nomeada.",
      links:[["CERT-In · nota CICA-2026-3630","https://www.cert-in.org.in/s2cMainServlet?CACODE=CICA-2026-3630&pageid=PUBADV01","Inglês"]]
    },
    {
      region:"RU",type:"bulletin",date:"2026-10-12",title:"Yandex Cloud registra indisponibilidade após dano físico",
      summary:"O status oficial atribuiu a interrupção à infraestrutura danificada de um centro de dados. É um caso de controle para investigar quedas de serviço antes de classificá-las como ciberataque.",
      links:[["Yandex Cloud · histórico de status","https://status.yandex.cloud/en/incidents/2136","Inglês"],["Kommersant · recuperação e impacto","https://www.kommersant.ru/doc/9093773","Russo"]]
    },
    {
      region:"BR",type:"incident",date:"2026-09-28",incidentId:"capes-br",title:"CAPES comunica acesso indevido à plataforma Meus Dados",
      summary:"A fundação afirmou que detectou em 23 de setembro acesso indevido a dados pessoais e iniciou apuração técnica. O aviso público descreve o escopo preliminar.",
      links:[["CAPES · comunicado original","https://www.gov.br/capes/pt-br/assuntos/noticias/comunicado-sobre-incidente-de-seguranca-na-plataforma-meus-dados","Português"]]
    },
    {
      region:"CN",type:"bulletin",date:"2026-09-18",title:"Polícia de Jiangsu publica cinco casos de fiscalização de segurança",
      summary:"O relato inclui um fornecedor de sistema público identificado apenas de forma genérica. O documento descreve risco de exposição de dados. A identificação da empresa e a confirmação do vazamento não constam daquele caso.",
      links:[["Polícia de Jiangsu · cinco casos típicos","https://gat.jiangsu.gov.cn/art/2026/9/18/art_6372_11831466.html","Chinês simplificado"]]
    },
    {
      region:"CN",type:"stats",title:"Hainan registrou oito incidentes tratados no relatório de julho",
      summary:"A administração provincial de comunicações publicou oito incidentes verificados e tratados. O boletim apresenta as detecções de dispositivos separadamente.",
      links:[["MIIT Hainan · relatório mensal","https://hnca.miit.gov.cn/zwgk/wlaqts/art/2026/art_209fa372fbca4467842fdbd5c5ed9543.html","Chinês simplificado"]]
    },
    {
      region:"CN",type:"bulletin",date:"2026-03-10",title:"CNCERT publica série de boletins semanais",
      summary:"A edição 9 integra a série nacional chinesa de dados sobre monitoramento e resposta a incidentes. O conteúdo ajuda a acompanhar as atividades reportadas por aquela rede.",
      links:[["CNCERT · edição 9 de 2026","https://www.cert.org.cn/publish/main/44/2026/20260310165912972939560/20260310165912972939560_.html","Chinês simplificado"]]
    },
    {
      region:"BR",type:"directory",title:"CVM, ANPD e CERT.br para pesquisa no Brasil",
      summary:"O IPE reúne comunicados empresariais e fatos relevantes. ANPD e CERT.br publicam séries agregadas que ajudam a entender a cobertura dos registros do país.",
      links:[["CVM · documentos IPE","https://dados.cvm.gov.br/dataset/cia_aberta-doc-ipe","Português"],["ANPD · resultados da fiscalização","https://www.gov.br/anpd/pt-br/assuntos/fiscalizacao/resultados-da-fiscalizacao","Português"],["CERT.br · estatísticas","https://stats.cert.br/","Português"]]
    }
  ]
};
