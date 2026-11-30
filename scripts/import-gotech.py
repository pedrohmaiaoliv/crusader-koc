"""Build the public map snapshot from the GoTech workbook and country reference."""
import argparse
from collections import Counter
from datetime import date, timedelta
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

SOURCE = "https://dgi.umd.edu/research-impact/publications/cyber-events-database-home"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
CHATGPT_RELEASE = date(2022, 11, 30)
CATEGORIES = {
    "ransomware": "ransomware",
    "denial of service": "ddos",
    "data theft": "dados",
    "data breach": "dados",
    "espionage": "espionagem",
}
LABELS = {
    "ransomware": "Ransomware",
    "ddos": "Interrupção por DDoS",
    "dados": "Exposição de dados",
    "espionagem": "Espionagem",
    "intrusao": "Incidente cibernético",
}

def records(workbook):
    with ZipFile(workbook) as archive:
        with archive.open("xl/sharedStrings.xml") as file:
            strings = ["".join(el.itertext()) for el in ET.parse(file).getroot()]
        with archive.open("xl/worksheets/sheet1.xml") as sheet:
            for _, row in ET.iterparse(sheet, events=("end",)):
                if row.tag != NS + "row":
                    continue
                record = {}
                for cell in row:
                    column = cell.attrib["r"].rstrip("0123456789")
                    if column not in {"A","B","C","D","I","M","N","V","X"}:
                        continue
                    value = cell.findtext(NS + "v")
                    if value is not None:
                        record[column] = strings[int(value)] if cell.attrib.get("t") == "s" else value
                yield record
                row.clear()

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

def category(record):
    value = (record.get("M", "") + " " + record.get("N", "")).lower()
    for clue, label in CATEGORIES.items():
        if clue in value:
            return label
    return "intrusao"

def public_link(url):
    if any(char.isspace() for char in url):
        return False
    try:
        parsed = urlsplit(url)
        return parsed.scheme in {"https", "http"} and parsed.hostname and not parsed.username and not parsed.hostname.endswith(".onion")
    except ValueError:
        return False

def write_trends(output, through, totals, original, ledger_path):
    ledger = json.loads(ledger_path.read_bytes())
    ai_through = date.fromisoformat(ledger["updated"])
    counts = Counter()
    seen = set()
    for entry in ledger["incidents"]:
        if entry.get("confidence") != "CONFIRMED" or entry.get("id") in seen:
            continue
        month = entry.get("date", "")[:7]
        if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", month) or not "2023-01" <= month <= ai_through.isoformat()[:7]:
            continue
        counts[month] += 1
        seen.add(entry.get("id"))

    months = []
    year, month = 2022, 12
    last = max(through, ai_through).isoformat()[:7]
    general_end = through.isoformat()[:7]
    ledger_end = ai_through.isoformat()[:7]
    while (key := f"{year}-{month:02}") <= last:
        months.append([
            key,
            totals[key] if key <= general_end else None,
            original[key] if key <= general_end else None,
            counts[key] if "2023-01" <= key <= ledger_end else None,
        ])
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)

    result = {
        "launch": CHATGPT_RELEASE.isoformat(),
        "generalThrough": through.isoformat(),
        "aiThrough": ai_through.isoformat(),
        "months": months,
    }
    output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    comparison = max(row[0] for row in months if row[1] is not None and row[3] is not None)
    print("Matched months through", comparison, {
        year: [sum(row[ix] or 0 for row in months if row[0][:4] == str(year) and row[0][5:] <= comparison[5:]) for ix in (1,2,3)]
        for year in range(2023, int(comparison[:4]) + 1)
    })

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("workbook", type=Path)
    parser.add_argument("countries", type=Path)
    parser.add_argument("--since", type=date.fromisoformat, required=True)
    parser.add_argument("--through", type=date.fromisoformat, required=True)
    parser.add_argument("--ai-ledger", type=Path)
    parser.add_argument("--occurrence-series", action="store_true")
    args = parser.parse_args()
    source_countries = json.loads(args.countries.read_bytes())
    codes = {item["cca3"]: item["cca2"] for item in source_countries}
    places = {
        item["cca2"]: [item["latlng"][1], item["latlng"][0]]
        for item in source_countries if len(item.get("latlng", [])) == 2
    }
    entries = []
    subtypes = Counter()
    totals, original = Counter(), Counter()
    counted = set()
    for row in records(args.workbook):
        key = row.get("A", "")
        if not re.fullmatch(r"[A-Za-z0-9]{16}", key):
            continue
        occurred = excel_date(row.get("C"))
        if occurred and CHATGPT_RELEASE < occurred <= args.through and key not in counted:
            bucket = occurred.isoformat()[:7]
            totals[bucket] += 1
            if row.get("B") == "1":
                original[bucket] += 1
            counted.add(key)
        when = excel_date(row.get("D"))
        if args.occurrence_series:
            when = occurred
        if not when or not args.since <= when <= args.through:
            continue
        org = " ".join(row.get("I", "").split())
        if not org or org in {"NA", "Undetermined", "Unknown"}:
            org = ""
        url = row.get("V", "").strip()
        if not public_link(url):
            continue
        geo = codes.get(row.get("X"))
        measure = category(row)
        subtypes[row.get("N")] += 1
        entries.append([
            "umd-" + key, when.isoformat(), geo, measure,
            LABELS[measure] + (" · " + org[:160] if org else ""),
            "Registro classificado pelo Cyber Events Database com base na fonte pública vinculada.",
            "Catalogado", "GoTech · Universidade de Maryland", url, None, None, "Projeto e metodologia", SOURCE,
            {"collection": "umd", "org": org[:160], "occurred": occurred.isoformat() if occurred else None,
             "originalMethod": row.get("B") == "1"},
        ])
    entries.sort(key=lambda row: (row[1], row[0]), reverse=True)
    dist = Path(__file__).resolve().parent.parent / "dist"
    payload = {"since": args.since.isoformat(), "through": args.through.isoformat(), "places": places, "entries": entries}
    filename = "historico-tendencias.json" if args.occurrence_series else "historico.json"
    (dist / filename).write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    if args.ai_ledger:
        write_trends(dist / "tendencias.json", args.through, totals, original, args.ai_ledger)
    print(len(entries), len({row[2] for row in entries} - {None}), Counter(row[1][:7] for row in entries))
    print(subtypes.most_common(15))

if __name__ == "__main__":
    main()
