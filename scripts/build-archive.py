"""Build compact historical archive chunks for Cloudflare KV (/api/archive)."""
import csv
from datetime import date, timedelta
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent
LOCAL_DATA = ROOT / ".local-data"
DIST = ROOT / "dist"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"

CATEGORIES = {
    "ransomware": "ransomware",
    "denial of service": "ddos",
    "data theft": "dados",
    "data breach": "dados",
    "espionage": "espionagem",
}

RELIABLE_CCTLDS = {
    "ad","ae","af","al","am","ao","ar","at","au","az","ba","bd","be","bg","bh","bo","br","by","ca","ch","cl","cn","cr","cu","cy","cz",
    "de","dk","do","dz","ec","ee","eg","es","et","fi","fr","ge","gh","gr","gt","hk","hn","hr","hu","id","ie","il","in","iq","ir","is","it",
    "jm","jo","jp","ke","kh","kr","kw","kz","lb","lk","lt","lu","lv","ma","md","mk","mm","mn","mo","mt","mx","my","ng","ni","nl","no","np","nz",
    "om","pa","pe","ph","pk","pl","pr","pt","py","qa","ro","rs","ru","sa","se","sg","si","sk","sv","th","tn","tr","tw","tz","ua","ug","uk","us","uy","uz","ve","vn","za","zw",
}

COUNTRY_PATTERNS = [
    ("BR", re.compile(r"\b(?:brazil|brasil|s[ãa]o paulo|rio de janeiro|bras[íi]lia|prefeitura|unimed|senai|sesi|sabesp|petrobras|correios)\b", re.I)),
    ("US", re.compile(r"\b(?:united states|u\.s\.a\.|california|texas|florida|new york|illinois|ohio|michigan|pennsylvania|virginia|georgia|washington|county of|city of)\b", re.I)),
    ("GB", re.compile(r"\b(?:united kingdom|london|england|scotland|wales|nhs|borough council|city council)\b", re.I)),
    ("CA", re.compile(r"\b(?:canada|ontario|quebec|toronto|vancouver|alberta|montreal)\b", re.I)),
    ("AU", re.compile(r"\b(?:australia|sydney|melbourne|queensland|brisbane|victoria pty)\b", re.I)),
    ("DE", re.compile(r"\b(?:germany|deutschland|gmbh|berlin|m[üu]nchen|frankfurt|hamburg)\b", re.I)),
    ("FR", re.compile(r"\b(?:france|paris|lyon|marseille|mairie de|commune de|h[ôo]pital)\b", re.I)),
    ("ES", re.compile(r"\b(?:spain|espa[ñn]a|madrid|barcelona|ayuntamiento|s\.l\.u?)\b", re.I)),
    ("IT", re.compile(r"\b(?:italy|italia|milano|roma|torino|s\.p\.a\.|comune di)\b", re.I)),
    ("MX", re.compile(r"\b(?:mexico|m[ée]xico|monterrey|guadalajara|s\.a\. de c\.v\.)\b", re.I)),
    ("JP", re.compile(r"\b(?:japan|tokyo|osaka|co\.,\s*ltd\.)\b", re.I)),
    ("IN", re.compile(r"\b(?:india|mumbai|delhi|bangalore|bengaluru|pvt\.?\s*ltd)\b", re.I)),
    ("NL", re.compile(r"\b(?:netherlands|amsterdam|rotterdam|b\.v\.)\b", re.I)),
    ("CH", re.compile(r"\b(?:switzerland|z[üu]rich|geneva|suisse)\b", re.I)),
    ("ZA", re.compile(r"\b(?:south africa|johannesburg|cape town|pty\s*\(ltd\))\b", re.I)),
]


def valid_country_codes():
    source_countries = json.loads((LOCAL_DATA / "countries.json").read_bytes())
    return {item["cca2"].upper() for item in source_countries if item.get("cca2")}


def excel_date(raw):
    if not raw or raw in {"NA", "Undetermined"}:
        return None
    try:
        return date(1899, 12, 30) + timedelta(days=int(float(raw)))
    except ValueError:
        try:
            return date.fromisoformat(raw[:10])
        except ValueError:
            return None


def parse_eu_date(raw):
    text = (raw or "").strip()
    if not text or text.lower().startswith("not avail"):
        return None
    m = re.match(r"^(\d{2})\.(\d{2})\.(\d{4})", text)
    if m:
        try:
            return date(int(m.group(3)), int(m.group(2)), int(m.group(1))).isoformat()
        except ValueError:
            return None
    m = re.match(r"^(\d{4}-\d{2}-\d{2})", text)
    if m:
        try:
            return date.fromisoformat(m.group(1)).isoformat()
        except ValueError:
            return None
    return None


def public_link(url):
    if not url or any(ch.isspace() for ch in url):
        return False
    try:
        parsed = urlsplit(url)
        return parsed.scheme in {"https", "http"} and bool(parsed.hostname) and not parsed.username and not parsed.hostname.endswith(".onion")
    except ValueError:
        return False


def category(record):
    value = (record.get("M", "") + " " + record.get("N", "")).lower()
    for clue, label in CATEGORIES.items():
        if clue in value:
            return label
    return "intrusao"


def infer_country(text):
    clean = (text or "").strip()
    if not clean:
        return None
    for domain in re.findall(r"\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\b", clean, re.I):
        tld = domain.rsplit(".", 1)[-1].lower()
        if tld in RELIABLE_CCTLDS:
            return "GB" if tld == "uk" else tld.upper()
    for code, pattern in COUNTRY_PATTERNS:
        if pattern.search(clean):
            return code
    return None


def build_umd():
    source_countries = json.loads((LOCAL_DATA / "countries.json").read_bytes())
    codes = {item["cca3"]: item["cca2"] for item in source_countries if item.get("cca3") and item.get("cca2")}
    existing_ids = {row[0] for row in json.loads((DIST / "historico.json").read_bytes()).get("entries", [])}

    rows = []
    seen = set()
    with ZipFile(LOCAL_DATA / "gotech-october-2026.xlsx") as archive:
        with archive.open("xl/sharedStrings.xml") as file:
            strings = ["".join(el.itertext()) for el in ET.parse(file).getroot()]
        with archive.open("xl/worksheets/sheet1.xml") as sheet:
            for _, row_el in ET.iterparse(sheet, events=("end",)):
                if row_el.tag != NS + "row":
                    continue
                rec = {}
                for cell in row_el:
                    col = cell.attrib["r"].rstrip("0123456789")
                    if col not in {"A", "C", "D", "I", "M", "N", "V", "X"}:
                        continue
                    val = cell.findtext(NS + "v")
                    if val is not None:
                        rec[col] = strings[int(val)] if cell.attrib.get("t") == "s" else val
                row_el.clear()

                key = rec.get("A", "")
                if not re.fullmatch(r"[A-Za-z0-9]{16}", key):
                    continue
                row_id = "umd-" + key
                if row_id in existing_ids or row_id in seen:
                    continue
                when = excel_date(rec.get("D")) or excel_date(rec.get("C"))
                if not when:
                    continue
                occurred = excel_date(rec.get("C"))
                url = rec.get("V", "").strip()
                if not public_link(url):
                    continue
                org = " ".join(rec.get("I", "").split())
                if org in {"NA", "Undetermined", "Unknown"}:
                    org = ""
                geo = codes.get(rec.get("X"))
                seen.add(row_id)
                rows.append([
                    row_id,
                    when.isoformat(),
                    geo,
                    category(rec),
                    org[:140],
                    url,
                    occurred.isoformat() if occurred else None,
                ])

    rows.sort(key=lambda r: (r[1], r[0]), reverse=True)
    payload = {
        "part": "umd",
        "since": rows[-1][1] if rows else None,
        "through": rows[0][1] if rows else None,
        "count": len(rows),
        "rows": rows,
    }
    out = LOCAL_DATA / "archive-umd.json"
    out.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"archive-umd.json: {len(rows)} rows, {out.stat().st_size / 1024:.1f} KiB ({payload['since']} -> {payload['through']})")


def build_ransom():
    sources = []
    rw_path = LOCAL_DATA / "ransomwatch-posts.json"
    if rw_path.exists():
        for item in json.loads(rw_path.read_bytes()):
            sources.append((item, "rw"))
    rl_path = LOCAL_DATA / "ransomlook-540d.json"
    if rl_path.exists():
        for item in json.loads(rl_path.read_bytes()):
            sources.append((item, "rl"))

    rows = []
    seen = set()
    for idx, (item, src_tag) in enumerate(sources):
        victim = " ".join(str(item.get("post_title") or "").split()).strip()
        group = " ".join(str(item.get("group_name") or "").split()).strip()
        discovered = str(item.get("discovered") or "").strip()[:10]
        if not victim or not group or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", discovered):
            continue
        dedup_key = (group.lower(), re.sub(r"[^a-z0-9]+", "", victim.lower())[:40], discovered[:7])
        if dedup_key in seen:
            continue
        seen.add(dedup_key)
        desc = " ".join(str(item.get("description") or "").split()).strip()
        country = infer_country(victim + (" " + desc[:180] if desc else ""))
        slug = re.sub(r"[^a-z0-9]+", "-", f"{group}-{victim}".lower()).strip("-")[:44]
        row_id = f"{src_tag}-{discovered.replace('-', '')}-{slug}-{idx}"
        rows.append([
            row_id,
            discovered,
            country,
            group[:40],
            victim[:140],
            src_tag,
        ])

    rows.sort(key=lambda r: (r[1], r[0]), reverse=True)
    payload = {
        "part": "ransomwatch",
        "since": rows[-1][1] if rows else None,
        "through": rows[0][1] if rows else None,
        "count": len(rows),
        "rows": rows,
    }
    out = LOCAL_DATA / "archive-ransomwatch.json"
    out.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    located = sum(1 for r in rows if r[2])
    print(f"archive-ransomwatch.json (2020-Hoje unified): {len(rows)} rows ({located} located), {out.stat().st_size / 1024:.1f} KiB ({payload['since']} -> {payload['through']})")


def build_eurepoc():
    valid_iso = valid_country_codes()
    eu_path = LOCAL_DATA / "eurepoc-1.3.csv"
    if not eu_path.exists():
        print("eurepoc-1.3.csv not found, skipping.")
        return

    rows = []
    seen = set()
    with eu_path.open("r", encoding="utf-8-sig", newline="") as f:
        for rec in csv.DictReader(f):
            inc_id = (rec.get("incident_id") or "").strip()
            if not inc_id or inc_id in seen:
                continue
            when = parse_eu_date(rec.get("start_date")) or parse_eu_date(rec.get("added_to_db"))
            if not when or when < "1983-01-01":
                continue
            title = " ".join((rec.get("name") or "").split()).strip()
            if not title:
                continue
            seen.add(inc_id)

            raw_type = (rec.get("incident_type") or "").lower()
            desc = " ".join((rec.get("description") or "").split()).strip()
            combined_type_text = raw_type + " " + title.lower()
            if "ransomware" in combined_type_text:
                cat = "ransomware"
            elif "espionage" in combined_type_text or "data theft" in raw_type:
                cat = "espionagem" if "espionage" in combined_type_text else "dados"
            elif "ddos" in combined_type_text or "denial of service" in combined_type_text:
                cat = "ddos"
            elif "supply chain" in combined_type_text:
                cat = "terceiros"
            elif "hijacking" in raw_type or "disruption" in raw_type:
                cat = "intrusao"
            else:
                cat = "dados" if "leak" in combined_type_text or "breach" in combined_type_text else "intrusao"

            targets = []
            for code in re.split(r"[;,\s]+", rec.get("receiver_country_alpha_2_code") or ""):
                c = "GB" if code.upper() == "UK" else code.upper()
                if c in valid_iso and c not in targets:
                    targets.append(c)

            origin = None
            for code in re.split(r"[;,\s]+", rec.get("initiator_alpha_2") or ""):
                c = "GB" if code.upper() == "UK" else code.upper()
                if c in valid_iso:
                    origin = c
                    break

            init_names = [n.strip() for n in (rec.get("initiator_name") or "").split(";") if n.strip() and n.strip().lower() not in {"unknown", "not available"}]
            init_unique = list(dict.fromkeys(init_names))[:3]
            attribution = "; ".join(init_unique) if init_unique else (rec.get("initiator_country") or "").split(";")[0].strip()
            if attribution.lower() in {"unknown", "not available"}:
                attribution = ""

            orgs = [n.strip() for n in (rec.get("receiver_name") or "").split(";") if n.strip() and n.strip().lower() not in {"unknown", "not available"}]
            org = list(dict.fromkeys(orgs))[0][:120] if orgs else ""

            url = ""
            for candidate in re.split(r"[;\s]+", (rec.get("source_url") or "") + " " + (rec.get("attribution_source_url") or "")):
                if public_link(candidate.strip()):
                    url = candidate.strip()
                    break
            if not url:
                url = "https://eurepoc.eu/database/"

            # Compact tuple: [id, date, targets, type, title, desc, org, url, origin, attribution]
            rows.append([
                "eu-" + inc_id,
                when,
                targets[:8],
                cat,
                title[:170],
                desc[:260],
                org,
                url[:220],
                origin,
                attribution[:100] if origin else "",
            ])

    rows.sort(key=lambda r: (r[1], r[0]), reverse=True)
    payload = {
        "part": "eurepoc",
        "since": rows[-1][1] if rows else None,
        "through": rows[0][1] if rows else None,
        "count": len(rows),
        "rows": rows,
    }
    out = LOCAL_DATA / "archive-eurepoc.json"
    out.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    routes = sum(1 for r in rows if r[8] and any(t != r[8] for t in r[2]))
    print(f"archive-eurepoc.json: {len(rows)} rows ({routes} with cross-border origin->target!), {out.stat().st_size / 1024:.1f} KiB ({payload['since']} -> {payload['through']})")


if __name__ == "__main__":
    build_umd()
    build_ransom()
    build_eurepoc()
