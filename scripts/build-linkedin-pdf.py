"""Generate a 7-slide 4:5 portrait LinkedIn Carousel PDF for Crusader: Kingdom of Cyber."""
from pathlib import Path
from reportlab.lib.colors import Color, HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "dist" / "fonts"
OUT_PDF = ROOT / "Crusader-Kingdom-of-Cyber-LinkedIn.pdf"

W, H = 810, 1012.5  # 4:5 portrait (1080x1350 @ 0.75pt/px) — ideal for LinkedIn PDF carousel

SITE_URL = "https://crusader-kingdom-of-ciber.crusader-ciber.workers.dev"
LINKEDIN_PEDRO = "https://www.linkedin.com/in/pedrohmaiaoliv"
LINKEDIN_VICTOR = "https://www.linkedin.com/in/victorbneves/"

# Register exact Crusader fonts
pdfmetrics.registerFont(TTFont("Orbitron", str(FONTS / "orbitron.ttf")))
pdfmetrics.registerFont(TTFont("Rajdhani", str(FONTS / "rajdhani-medium.ttf")))
pdfmetrics.registerFont(TTFont("Rajdhani-Bold", str(FONTS / "rajdhani-bold.ttf")))
pdfmetrics.registerFont(TTFont("Mono", str(FONTS / "share-tech-mono.ttf")))

# Palette
BG = HexColor("#060a12")
BG_PANEL = HexColor("#0d1526")
BG_PANEL_ACCENT = HexColor("#0f2038")
BORDER = HexColor("#233654")
CYAN = HexColor("#38bdf8")
CYAN_SOFT = HexColor("#7dd3fc")
VIOLET = HexColor("#a855f7")
VIOLET_SOFT = HexColor("#d8b4fe")
ROSE = HexColor("#f43f5e")
ROSE_SOFT = HexColor("#fda4af")
GREEN = HexColor("#22c55e")
GREEN_SOFT = HexColor("#86efac")
AMBER = HexColor("#f59e0b")
AMBER_SOFT = HexColor("#fde68a")
EMERALD = HexColor("#10b981")
EMERALD_SOFT = HexColor("#6ee7b7")
SLATE = HexColor("#94a6c2")
TEXT = HexColor("#dbe7f6")
WHITE = HexColor("#f8fafc")


def wrap_lines(c, text, font, size, max_width):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        test = (cur + " " + w).strip()
        if c.stringWidth(test, font, size) <= max_width:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def draw_wrapped(c, text, x, y_top, font, size, max_width, color=TEXT, leading=None):
    leading = leading or size * 1.32
    lines = wrap_lines(c, text, font, size, max_width)
    c.setFont(font, size)
    c.setFillColor(color)
    y = y_top
    for line in lines:
        c.drawString(x, y, line)
        y -= leading
    return y


def draw_bg(c):
    c.setFillColor(BG)
    c.rect(0, 0, W, H, stroke=0, fill=1)
    c.saveState()
    c.setFillColor(Color(0.22, 0.74, 0.97, alpha=0.08))
    c.circle(W * 0.88, H * 0.88, 220, stroke=0, fill=1)
    c.setFillColor(Color(0.66, 0.33, 0.97, alpha=0.07))
    c.circle(W * 0.12, H * 0.14, 240, stroke=0, fill=1)
    c.setStrokeColor(Color(0.58, 0.77, 1.0, alpha=0.045))
    c.setLineWidth(0.6)
    step = 36
    for gx in range(0, int(W) + 1, step):
        c.line(gx, 0, gx, H)
    for gy in range(0, int(H) + 1, step):
        c.line(0, gy, W, gy)
    c.restoreState()


def draw_chrome(c, page_num, total_pages, sub_label, foot_text, foot_url=None, right_hint=None):
    draw_bg(c)
    mx = 54
    top_y = H - 56
    c.setFillColor(Color(0.22, 0.74, 0.97, alpha=0.22))
    c.circle(mx + 7, top_y - 2, 11, stroke=0, fill=1)
    c.setFillColor(CYAN)
    c.circle(mx + 7, top_y - 2, 6, stroke=0, fill=1)

    c.setFont("Orbitron", 16)
    c.setFillColor(WHITE)
    c.drawString(mx + 26, top_y - 4, "CRUSADER")
    c.setFont("Mono", 9.5)
    c.setFillColor(CYAN_SOFT)
    c.drawString(mx + 26, top_y - 18, sub_label)

    pill_txt = f"{page_num:02d} / {total_pages:02d}"
    pw = 78
    px = W - mx - pw
    c.setFillColor(BG_PANEL)
    c.setStrokeColor(BORDER)
    c.setLineWidth(1)
    c.roundRect(px, top_y - 16, pw, 24, 12, stroke=1, fill=1)
    c.setFont("Mono", 12)
    c.setFillColor(SLATE)
    c.drawCentredString(px + pw / 2, top_y - 8, pill_txt)

    c.setStrokeColor(Color(0.58, 0.77, 1.0, alpha=0.18))
    c.setLineWidth(1)
    c.line(mx, top_y - 32, W - mx, top_y - 32)

    fy = 54
    c.line(mx, fy + 22, W - mx, fy + 22)
    c.setFont("Mono", 12)
    c.setFillColor(CYAN_SOFT if foot_url else SLATE)
    c.drawString(mx, fy, foot_text)
    if foot_url:
        fw = c.stringWidth(foot_text, "Mono", 12)
        c.linkURL(foot_url, (mx, fy - 4, mx + fw + 6, fy + 14), relative=0)
    if right_hint:
        c.setFont("Mono", 12)
        c.setFillColor(CYAN)
        c.drawRightString(W - mx, fy, right_hint)


def draw_kicker(c, text, x, y_top):
    c.setFont("Mono", 12.5)
    tw = c.stringWidth(text.upper(), "Mono", 12.5) + 22
    c.setFillColor(Color(0.22, 0.74, 0.97, alpha=0.14))
    c.setStrokeColor(Color(0.22, 0.74, 0.97, alpha=0.45))
    c.setLineWidth(1)
    c.roundRect(x, y_top - 24, tw, 26, 6, stroke=1, fill=1)
    c.setFillColor(CYAN_SOFT)
    c.drawString(x + 11, y_top - 15, text.upper())
    return y_top - 42


def draw_card(c, x, y_bottom, w, h, fill=BG_PANEL, border=BORDER, left_accent=None, radius=11):
    c.setFillColor(fill)
    c.setStrokeColor(border)
    c.setLineWidth(1.1)
    c.roundRect(x, y_bottom, w, h, radius, stroke=1, fill=1)
    if left_accent:
        c.setFillColor(left_accent)
        c.roundRect(x, y_bottom, 5, h, 2.5, stroke=0, fill=1)


def draw_badge(c, text, x, y_base, fg, bg_alpha_color):
    c.setFont("Mono", 11.5)
    tw = c.stringWidth(text.upper(), "Mono", 11.5) + 18
    c.setFillColor(bg_alpha_color)
    c.setStrokeColor(fg)
    c.setLineWidth(0.9)
    c.roundRect(x, y_base - 4, tw, 20, 5, stroke=1, fill=1)
    c.setFillColor(fg)
    c.drawString(x + 9, y_base + 2, text.upper())
    return tw


def build_pdf():
    c = canvas.Canvas(str(OUT_PDF), pagesize=(W, H))
    c.setTitle("Crusader: Kingdom of Cyber · Guia do Observatório")
    c.setAuthor("Pedro Maia (@pedrohmaiaoliv)")
    mx = 54
    cw = W - 2 * mx

    # ==================== SLIDE 1: CAPA ====================
    draw_chrome(c, 1, 7, "KINGDOM OF CYBER", "crusader-kingdom-of-ciber.crusader-ciber.workers.dev", SITE_URL, "Deslize para ver item por item ->")
    y = draw_kicker(c, "Observatório aberto · 1983 até hoje", mx, H - 135)

    c.setFont("Orbitron", 46)
    c.setFillColor(WHITE)
    c.drawString(mx, y - 42, "CRUSADER:")
    c.setFillColor(CYAN)
    c.drawString(mx, y - 96, "KINGDOM OF CYBER")

    y = draw_wrapped(
        c,
        "Um radar público em português para acompanhar ciberataques documentados no mundo e no Brasil — saindo da manchete direto para a evidência primária.",
        mx, y - 144, "Rajdhani", 22, cw, TEXT, 29
    )

    ky = y - 155
    kw = (cw - 28) / 3
    kh = 132
    kpis = [
        ("57.000+", "Incidentes públicos documentados (1983–Hoje)", CYAN),
        ("50 fontes", "Monitoradas ao vivo a cada 15 min na nuvem", ROSE_SOFT),
        ("100%", "Auditável com link para a fonte original", VIOLET_SOFT),
    ]
    for i, (num, desc, col) in enumerate(kpis):
        kx = mx + i * (kw + 14)
        draw_card(c, kx, ky, kw, kh, fill=BG_PANEL_ACCENT if i == 0 else BG_PANEL, border=Color(0.22, 0.74, 0.97, alpha=0.4) if i == 0 else BORDER)
        c.setFont("Mono", 31)
        c.setFillColor(col)
        c.drawString(kx + 18, ky + kh - 46, num)
        draw_wrapped(c, desc, kx + 18, ky + kh - 76, "Rajdhani-Bold", 15.5, kw - 34, TEXT, 20)

    qy = ky - 148
    draw_card(c, mx, qy, cw, 118, fill=BG_PANEL, border=BORDER, left_accent=CYAN)
    draw_wrapped(
        c,
        "Projeto nascido de uma conversa com meu amigo e mentor @victorbneves e construído por @pedrohmaiaoliv (PO Consultant). Veja nos próximos slides o que cada dado mede e o link direto no final.",
        mx + 22, qy + 84, "Rajdhani", 19, cw - 42, WHITE, 26
    )
    c.showPage()

    # ==================== SLIDE 2: RADAR & GLOBO 3D ====================
    draw_chrome(c, 2, 7, "ITEM 01 · RADAR GLOBAL", "Abrir Radar ao vivo ->", SITE_URL, "02 / 07 ->")
    y = draw_kicker(c, "Visualização & Filtros", mx, H - 122)

    c.setFont("Orbitron", 31)
    c.setFillColor(WHITE)
    c.drawString(mx, y - 28, "GLOBO 3D INTERATIVO")
    c.setFillColor(CYAN)
    c.drawString(mx, y - 66, "E FILTROS SINCRONIZADOS")

    y = draw_wrapped(
        c,
        "Qualquer filtro escolhido (como Brasil ou um período específico) atualiza ao mesmo tempo KPIs, lista, mapa, relatório executivo e exportações.",
        mx, y - 106, "Rajdhani", 20, cw, TEXT, 26
    )

    cards2 = [
        ("Globo 3D coroplético + Mapa 2D",
         "Países coloridos por intensidade de registros, marcadores por criticidade e separação visual entre local afetado confirmado e jurisdição, domínio ou alerta.",
         CYAN, BG_PANEL_ACCENT),
        ("Filtros limpos por seleção",
         "Janelas de 24h até 1983–Hoje (mais datas personalizadas), seletor de País com Brasil fixado no topo, Tipo de ataque, Criticidade, Base de dados e Recorte rápido.",
         BORDER, BG_PANEL),
        ("+1.290 rotas atribuídas nas fontes primárias",
         "Selecione qualquer rota direcionada (ex.: China -> Brasil) para destacar origem e alvo no globo, com resumo do ataque e link para quem fez a atribuição (EuRepoC, AI Ledger e relatórios oficiais).",
         VIOLET, BG_PANEL),
    ]
    cy = y - 16
    for title, body, accent, fill in cards2:
        ch = 160
        cy -= ch
        draw_card(c, mx, cy, cw, ch, fill=fill, border=accent if fill == BG_PANEL_ACCENT else BORDER, left_accent=accent if accent != BORDER else None)
        c.setFont("Orbitron", 17.5)
        c.setFillColor(WHITE)
        c.drawString(mx + 22, cy + ch - 38, title)
        draw_wrapped(c, body, mx + 22, cy + ch - 68, "Rajdhani", 18.5, cw - 44, TEXT, 24)
        cy -= 18
    c.showPage()

    # ==================== SLIDE 3: RIGOR DE EVIDÊNCIA ====================
    draw_chrome(c, 3, 7, "ITEM 02 · AUDITORIA", "Ver acervo de Documentos OSINT ->", SITE_URL + "/osint", "03 / 07 ->")
    y = draw_kicker(c, "Sem misturar fato com rumor", mx, H - 122)

    c.setFont("Orbitron", 31)
    c.setFillColor(WHITE)
    c.drawString(mx, y - 28, "GRAU DE CONFIRMAÇÃO")
    c.setFillColor(CYAN)
    c.drawString(mx, y - 66, "ANTES DA CRITICIDADE")

    y = draw_wrapped(
        c,
        "Sem precisar abrir uma ficha, cada card responde de frente às duas perguntas mais importantes de um observatório auditável: o que está sendo contado e quem confirmou isso.",
        mx, y - 106, "Rajdhani", 20, cw, TEXT, 26
    )

    cards3 = [
        ("Confirmado", "Evidência primária verificada", GREEN, GREEN_SOFT, Color(0.13, 0.77, 0.37, alpha=0.18),
         "Comunicados oficiais, reguladores (Washington AG, Breach Census), CERTs, CISA KEV, Have I Been Pwned, Univ. de Maryland (GoTech), EuRepoC, Observatório Europeu e AI Hacking Incidents."),
        ("Reivindicado", "Sites de vazamento de ransomware", AMBER, AMBER_SOFT, Color(0.96, 0.62, 0.04, alpha=0.18),
         "Monitoramento contínuo do RansomLook (500 casos ao vivo) + histórico unificado 2020–2026 com +31.200 registros. Claramente rotulado como reivindicação de grupo, nunca como confirmação oficial."),
        ("Em triagem", "43 feeds de CERTs e imprensa (15 min)", SLATE, WHITE, Color(0.58, 0.64, 0.72, alpha=0.2),
         "Boletins técnicos (CERT.br, CISA, NCSC UK/NL, CERT-EU, Citizen Lab) e veículos especializados monitorados automaticamente a cada 15 min, sempre com link para a matéria original."),
    ]
    cy = y - 16
    for badge_lbl, sub, accent, fg, bg_a, body in cards3:
        ch = 166
        cy -= ch
        draw_card(c, mx, cy, cw, ch, fill=BG_PANEL, border=BORDER, left_accent=accent)
        bw = draw_badge(c, badge_lbl, mx + 22, cy + ch - 40, fg, bg_a)
        c.setFont("Orbitron", 16)
        c.setFillColor(WHITE)
        c.drawString(mx + 34 + bw, cy + ch - 36, sub)
        draw_wrapped(c, body, mx + 22, cy + ch - 72, "Rajdhani", 18, cw - 44, TEXT, 23.5)
        cy -= 16
    c.showPage()

    # ==================== SLIDE 4: POR QUE 57 MIL E NÃO MILHÕES ====================
    draw_chrome(c, 4, 7, "ITEM 03 · METODOLOGIA", "Ler documentação completa ->", SITE_URL + "/projeto", "04 / 07 ->")
    y = draw_kicker(c, "Leitura correta dos dados", mx, H - 122)

    c.setFont("Orbitron", 31)
    c.setFillColor(WHITE)
    c.drawString(mx, y - 28, "POR QUE 57 MIL CASOS")
    c.setFillColor(CYAN)
    c.drawString(mx, y - 66, "E NÃO 'MILHÕES'?")

    y = draw_wrapped(
        c,
        "Em cibersegurança, existe uma diferença enorme entre ruído automatizado de rede e incidentes públicos documentados contra organizações.",
        mx, y - 106, "Rajdhani", 20, cw, TEXT, 26
    )

    bw2 = (cw - 18) / 2
    bh2 = 200
    by2 = y - 22 - bh2
    draw_card(c, mx, by2, bw2, bh2, fill=BG_PANEL, border=BORDER)
    c.setFont("Orbitron", 16)
    c.setFillColor(SLATE)
    c.drawString(mx + 20, by2 + bh2 - 36, "TELEMETRIA (MILHÕES/DIA)")
    draw_wrapped(
        c,
        "Antivírus, firewalls e honeypots contam cada varredura de porta, bot tentando senha ou download bloqueado. São milhões de eventos diários — não milhões de empresas invadidas.",
        mx + 20, by2 + bh2 - 68, "Rajdhani", 18, bw2 - 40, TEXT, 23
    )

    draw_card(c, mx + bw2 + 18, by2, bw2, bh2, fill=BG_PANEL_ACCENT, border=CYAN)
    c.setFont("Orbitron", 16)
    c.setFillColor(CYAN_SOFT)
    c.drawString(mx + bw2 + 38, by2 + bh2 - 36, "INCIDENTES (57.000+)")
    draw_wrapped(
        c,
        "O Crusader cataloga apenas ataques confirmados ou notificados publicamente contra vítimas identificáveis, com data e fonte verificável de 1983 até hoje.",
        mx + bw2 + 38, by2 + bh2 - 68, "Rajdhani", 18, bw2 - 40, WHITE, 23
    )

    ry = by2 - 285
    draw_card(c, mx, ry, cw, 262, fill=BG_PANEL, border=BORDER, left_accent=CYAN)
    c.setFont("Orbitron", 17)
    c.setFillColor(WHITE)
    c.drawString(mx + 22, ry + 226, "3 MOTIVOS REAIS DESSE VOLUME")
    bullets = [
        "1. Subnotificação global: grande parte das invasões nunca vem a público por sigilo corporativo ou por não ser descoberta.",
        "2. Leis de transparência são recentes: notificação obrigatória de vazamentos surgiu nos últimos 10–20 anos (GDPR 2018, LGPD 2020).",
        "3. Rigor contra distorção: panes comuns de TI não entram, e a 'Média / dia' é omitida em recortes > 1 ano para não confundir aumento de fontes com alta histórica.",
    ]
    by_cur = ry + 190
    for b in bullets:
        by_cur = draw_wrapped(c, b, mx + 22, by_cur, "Rajdhani", 17.5, cw - 44, TEXT, 22.5) - 10
    c.showPage()

    # ==================== SLIDE 5: ALERTA BRASIL & RELATÓRIO ====================
    draw_chrome(c, 5, 7, "ITEM 04 · BRASIL & EXECUTIVO", "Abrir Radar filtrado para o Brasil ->", SITE_URL + "/?pais=BR", "05 / 07 ->")
    y = draw_kicker(c, "Foco nacional & entrega executiva", mx, H - 122)

    c.setFont("Orbitron", 31)
    c.setFillColor(WHITE)
    c.drawString(mx, y - 28, "ALERTA BRASIL +")
    c.setFillColor(CYAN)
    c.drawString(mx, y - 66, "RELATÓRIO EM 1 CLIQUE")

    y = draw_wrapped(
        c,
        "Pensado para sair do acompanhamento diário direto para uma reunião de diretoria, comitê de risco ou análise técnica em poucos segundos.",
        mx, y - 106, "Rajdhani", 20, cw, TEXT, 26
    )

    cards5 = [
        ("ALERTA BRASIL", "Monitoramento dedicado", ROSE, ROSE_SOFT, Color(0.96, 0.25, 0.37, alpha=0.2),
         "Exibe apenas casos com vínculo explícito com o Brasil (CERT.br, CISA, vazamentos e imprensa), eliminando falsos positivos de outros países e com alertas opcionais no navegador."),
        ("PDF / A4", "Relatório Executivo + CSV / JSON", CYAN, CYAN_SOFT, Color(0.22, 0.74, 0.97, alpha=0.18),
         "Qualquer recorte filtrado gera um Relatório Executivo formatado para impressão em PDF/A4 (fundo branco limpo), além de exportação imediata em CSV e JSON."),
        ("OSINT", "Acervo de Documentos Públicos", VIOLET, VIOLET_SOFT, Color(0.66, 0.33, 0.97, alpha=0.2),
         "Página dedicada reunindo comunicados oficiais, notas de reguladores e reportagens locais com idioma, tipo de documento e cruzamento direto com as fichas do Radar."),
    ]
    cy = y - 16
    for badge_lbl, sub, accent, fg, bg_a, body in cards5:
        ch = 164
        cy -= ch
        draw_card(c, mx, cy, cw, ch, fill=BG_PANEL, border=BORDER, left_accent=accent)
        bw = draw_badge(c, badge_lbl, mx + 22, cy + ch - 40, fg, bg_a)
        c.setFont("Orbitron", 16)
        c.setFillColor(WHITE)
        c.drawString(mx + 34 + bw, cy + ch - 36, sub)
        draw_wrapped(c, body, mx + 22, cy + ch - 72, "Rajdhani", 18, cw - 44, TEXT, 23.5)
        cy -= 16
    c.showPage()

    # ==================== SLIDE 6: ERA DA IA ====================
    draw_chrome(c, 6, 7, "ITEM 05 · ERA DA IA", "Explorar a aba Era da IA ->", SITE_URL + "/tendencias", "06 / 07 ->")
    y = draw_kicker(c, "Séries históricas · 2023 a 2026", mx, H - 122)

    c.setFont("Orbitron", 31)
    c.setFillColor(WHITE)
    c.drawString(mx, y - 28, "ABA ERA DA IA E OS")
    c.setFillColor(VIOLET_SOFT)
    c.drawString(mx, y - 66, "MARCOS DE 2026")

    y = draw_wrapped(
        c,
        "Compara ano calendário completo (01/01 a 31/12) e mês a mês os incidentes gerais vs. operações com uso de IA confirmado — abrindo por padrão em bases contínuas desde 2023.",
        mx, y - 106, "Rajdhani", 19.5, cw, TEXT, 25.5
    )

    mw = (cw - 18) / 2
    mh = 166
    milestones = [
        ("07/04/2026", "Claude Mythos", ROSE, ROSE_SOFT,
         "Preview de fronteira fechada (Project Glasswing) — marco inicial da escalada de agentes em 2026."),
        ("09/06/2026", "Claude Fable 5", VIOLET, VIOLET_SOFT,
         "Nova geração de agentes autônomos acompanhada na janela de jun/2026 contra a linha de base."),
        ("27/07/2026", "Kimi K3 (2,8T aberto)", EMERALD, EMERALD_SOFT,
         "Primeiro modelo open-weights de 2,8 trilhões de parâmetros rodável localmente sem filtros de API."),
        ("04–09/11/2026", "Kimi K3.1 Pro & 5.2", AMBER, AMBER_SOFT,
         "K3.1 Pro trouxe redução deliberada de dados ofensivos (cyber-throttling: 90,5% -> 81,0%)."),
    ]
    top_grid = y - 18
    for idx, (dt, title, border_col, tag_col, desc) in enumerate(milestones):
        col_i = idx % 2
        row_i = idx // 2
        mx_i = mx + col_i * (mw + 18)
        my_i = top_grid - (row_i + 1) * mh - row_i * 16
        draw_card(c, mx_i, my_i, mw, mh, fill=BG_PANEL, border=border_col)
        c.setFont("Mono", 12)
        c.setFillColor(tag_col)
        c.drawString(mx_i + 18, my_i + mh - 30, dt)
        c.setFont("Orbitron", 16.5)
        c.setFillColor(WHITE)
        c.drawString(mx_i + 18, my_i + mh - 56, title)
        draw_wrapped(c, desc, mx_i + 18, my_i + mh - 84, "Rajdhani", 16.5, mw - 34, TEXT, 21.5)

    note_y = top_grid - 2 * mh - 16 - 118
    draw_card(c, mx, note_y, cw, 100, fill=BG_PANEL_ACCENT, border=BORDER, left_accent=CYAN)
    draw_wrapped(
        c,
        "Transparência metodológica: cada janela compara a média mensal contra a linha de base pré-Mythos (2023–mar/2026), deixando explícito que associação temporal não prova causalidade exclusiva de um único modelo.",
        mx + 22, note_y + 72, "Rajdhani", 17.5, cw - 42, TEXT, 22.5
    )
    c.showPage()

    # ==================== SLIDE 7: GOVERNANÇA, ARQUITETURA & CTA ====================
    draw_chrome(c, 7, 7, "ITEM 06 · GOVERNANÇA & ACESSO", "Salve ou compartilhe com seu time de Segurança & Produto", None, "FIM · 07 / 07")
    y = draw_kicker(c, "Transparência & ISO/IEC 42001", mx, H - 122)

    c.setFont("Orbitron", 31)
    c.setFillColor(WHITE)
    c.drawString(mx, y - 28, "GOVERNANÇA DE IA")
    c.setFillColor(CYAN)
    c.drawString(mx, y - 66, "E ACESSO AO VIVO")

    c1y = y - 260
    draw_card(c, mx, c1y, cw, 174, fill=BG_PANEL_ACCENT, border=CYAN, left_accent=VIOLET)
    bw = draw_badge(c, "Model Card", mx + 22, c1y + 134, VIOLET_SOFT, Color(0.66, 0.33, 0.97, alpha=0.22))
    c.setFont("Orbitron", 16)
    c.setFillColor(WHITE)
    c.drawString(mx + 34 + bw, c1y + 138, "O que a IA faz — e o que NÃO faz")
    draw_wrapped(
        c,
        "Contagens, países, rotas atribuídas, criticidade e relatórios são 100% determinísticos a partir das fontes primárias. O Llama 3.1 (Cloudflare Workers AI) atua apenas sob demanda dentro da ficha como apoio para resumir o possível impacto.",
        mx + 22, c1y + 104, "Rajdhani", 18, cw - 44, TEXT, 23.5
    )

    c2y = c1y - 168
    draw_card(c, mx, c2y, cw, 150, fill=BG_PANEL, border=BORDER, left_accent=CYAN)
    c.setFont("Orbitron", 16.5)
    c.setFillColor(WHITE)
    c.drawString(mx + 22, c2y + 114, "Arquitetura leve, segura e rodando na borda")
    draw_wrapped(
        c,
        "HTML/CSS/JS puros (zero CDN externa), Cloudflare Workers + KV persistente com Cron Triggers a cada 15 min, CSP estrita (frame-src 'none'), HSTS, rate limit por IP e startup em ~60 ms.",
        mx + 22, c2y + 84, "Rajdhani", 18, cw - 44, TEXT, 23.5
    )

    ctay = c2y - 232
    draw_card(c, mx, ctay, cw, 208, fill=BG_PANEL_ACCENT, border=CYAN, radius=14)
    c.setFont("Mono", 13)
    c.setFillColor(CYAN_SOFT)
    c.drawCentredString(W / 2, ctay + 174, "ACESSE E TESTE AO VIVO GRATUITAMENTE")

    btn_w, btn_h = cw - 68, 48
    btn_x, btn_y = mx + 34, ctay + 106
    c.setFillColor(CYAN)
    c.roundRect(btn_x, btn_y, btn_w, btn_h, 9, stroke=0, fill=1)
    c.setFont("Mono", 15.5)
    c.setFillColor(HexColor("#04101f"))
    c.drawCentredString(W / 2, btn_y + 19, SITE_URL)
    c.linkURL(SITE_URL, (btn_x, btn_y, btn_x + btn_w, btn_y + btn_h), relative=0)

    c.setFont("Rajdhani-Bold", 17)
    c.setFillColor(WHITE)
    c.drawCentredString(W / 2, ctay + 66, "Por @pedrohmaiaoliv (PO Consultant · LinkedIn & GitHub)")
    c.linkURL(LINKEDIN_PEDRO, (W / 2 - 200, ctay + 58, W / 2 + 200, ctay + 82), relative=0)

    c.setFont("Rajdhani", 16.5)
    c.setFillColor(CYAN_SOFT)
    c.drawCentredString(W / 2, ctay + 36, "Inspirado em conversa com meu amigo e mentor @victorbneves")
    c.linkURL(LINKEDIN_VICTOR, (W / 2 - 200, ctay + 28, W / 2 + 200, ctay + 52), relative=0)

    c.showPage()
    c.save()
    print("Generated:", OUT_PDF, f"({OUT_PDF.stat().st_size / 1024:.1f} KiB)")


if __name__ == "__main__":
    build_pdf()
