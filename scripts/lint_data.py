#!/usr/bin/env python3
"""
Basketball Time — Automated Data & Version Sync Linter (v20.8)
Checks:
  1. JSON validity & unique IDs across all 6 data/*.json files
  2. data/events.json text quality (zero broken punctuation, dangling tails, typos, unknown placeholders)
  3. data/actions.json -> data/cutins.json referential integrity & baseRate bounds
  4. index.html <-> sw.js version / cache name & query string sync
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ERRORS = []
WARNINGS = []


def err(msg):
    ERRORS.append(msg)


def warn(msg):
    WARNINGS.append(msg)


def load_json(rel):
    p = ROOT / rel
    if not p.exists():
        err(f"Missing required file: {rel}")
        return None
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        err(f"Invalid JSON in {rel}: {e}")
        return None


def check_unique_ids(items, label):
    seen = set()
    for item in items:
        iid = item.get("id")
        if not iid:
            err(f"{label}: entry missing 'id'")
            continue
        if iid in seen:
            err(f"{label}: duplicate id '{iid}'")
        seen.add(iid)
    return seen


def lint_events(ev_data):
    events = ev_data.get("events", ev_data) if isinstance(ev_data, dict) else ev_data
    check_unique_ids(events, "data/events.json")
    known_phs = {
        "coachName", "legendName", "pgMentorName", "rivalName",
        "rivalTeam", "teamName", "teammateName", "vetName", "vetRoleLabel"
    }
    for e in events:
        eid = e.get("id", "?")
        fields = [("title", e.get("title", "")), ("desc", e.get("desc", ""))]
        for ci, ch in enumerate(e.get("choices", [])):
            fields.append((f"choices[{ci}].label", ch.get("label", "")))
            for rk in ("ok", "fail"):
                r = ch.get(rk) or {}
                fields.append((f"choices[{ci}].{rk}", r.get("text", "") or r.get("msg", "")))
        for fn, txt in fields:
            if not isinstance(txt, str) or not txt:
                continue
            if "\ufffd" in txt:
                err(f"events.json {eid}.{fn}: contains corrupted U+FFFD char")
            if re.search(r"[！。！？]\s*、", txt):
                err(f"events.json {eid}.{fn}: broken punctuation splice -> {txt}")
            if re.search(r"([，。！？；：、])\1+", txt):
                err(f"events.json {eid}.{fn}: duplicate punctuation -> {txt}")
            if "贏低" in txt:
                err(f"events.json {eid}.{fn}: typo '贏低' -> {txt}")
            if re.search(r"但拍攝令[。！]?$", txt):
                err(f"events.json {eid}.{fn}: truncated sentence -> {txt}")
            for ph in re.findall(r"\{\{([a-zA-Z0-9_]+)\}\}", txt):
                if ph not in known_phs:
                    err(f"events.json {eid}.{fn}: unknown placeholder '{{{{{ph}}}}}'")
            if re.search(r"\{[^{}]+\}", re.sub(r"\{\{[a-zA-Z0-9_]+\}\}", "", txt)):
                warn(f"events.json {eid}.{fn}: single-brace token found -> {txt}")


def lint_actions_and_cutins(act_data, cut_data):
    cutins = cut_data.get("cutins", cut_data) if isinstance(cut_data, dict) else cut_data
    cutin_ids = check_unique_ids(cutins, "data/cutins.json")

    actions = act_data.get("actions", act_data) if isinstance(act_data, dict) else act_data
    check_unique_ids(actions, "data/actions.json")

    for a in actions:
        aid = a.get("id", "?")
        cid = a.get("cutinId")
        if cid and cid not in cutin_ids:
            err(f"actions.json {aid}: invalid cutinId '{cid}' not found in cutins.json")
        br = a.get("baseRate")
        if br is not None and (not isinstance(br, (int, float)) or br < 15 or br > 85):
            err(f"actions.json {aid}: baseRate {br} out of reasonable bounds [15, 85]")


def lint_version_sync():
    idx = (ROOT / "index.html").read_text(encoding="utf-8")
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")

    m_sw = re.search(r'CACHE_NAME\s*=\s*"([^"]+)"', sw)
    m_idx = re.search(r'APP_CACHE_NAME\s*=\s*"([^"]+)"', idx)
    if not m_sw:
        err("sw.js: CACHE_NAME not found")
    if not m_idx:
        err("index.html: APP_CACHE_NAME not found")
    if m_sw and m_idx and m_sw.group(1) != m_idx.group(1):
        err(f"Version mismatch: sw.js CACHE_NAME='{m_sw.group(1)}' != index.html APP_CACHE_NAME='{m_idx.group(1)}'")

    for asset in ("ui-refactor.css", "ui-refactor.js"):
        m_i = re.search(rf'{re.escape(asset)}\?v=([A-Za-z0-9_.-]+)', idx)
        m_s = re.search(rf'{re.escape(asset)}\?v=([A-Za-z0-9_.-]+)', sw)
        if m_i and m_s and m_i.group(1) != m_s.group(1):
            err(f"Asset query mismatch for {asset}: index.html={m_i.group(1)} vs sw.js={m_s.group(1)}")


def main():
    ev_data = load_json("data/events.json")
    act_data = load_json("data/actions.json")
    cut_data = load_json("data/cutins.json")
    lg_data = load_json("data/leagues.json")
    sk_data = load_json("data/skills.json")
    org_data = load_json("data/origins.json")

    if ev_data is not None:
        lint_events(ev_data)
    if act_data is not None and cut_data is not None:
        lint_actions_and_cutins(act_data, cut_data)
    if lg_data is not None:
        check_unique_ids(lg_data.get("leagues", []), "data/leagues.json")
        mod_data = load_json("data/sample_mod.json")
        if mod_data is not None:
            base_ids = {(l["id"], t["id"]) for l in lg_data.get("leagues", []) for t in l.get("teams", [])}
            mod_ids = {(l["id"], t["id"]) for l in mod_data.get("leagues", []) for t in l.get("teams", [])}
            if base_ids != mod_ids:
                err(f"sample_mod.json team IDs mismatch leagues.json: diff={base_ids ^ mod_ids}")
    if sk_data is not None:
        check_unique_ids(sk_data.get("skills", []), "data/skills.json")
    if org_data is not None and isinstance(org_data.get("origins"), list):
        check_unique_ids(org_data.get("origins", []), "data/origins.json")

    lint_version_sync()

    print(f"=== Basketball Time Data & Version Lint ===")
    print(f"Errors: {len(ERRORS)} | Warnings: {len(WARNINGS)}")
    for w in WARNINGS:
        print(f"  [WARN] {w}")
    for e in ERRORS:
        print(f"  [FAIL] {e}")

    if ERRORS:
        sys.exit(1)
    print("ALL CHECKS PASSED!")


if __name__ == "__main__":
    main()
