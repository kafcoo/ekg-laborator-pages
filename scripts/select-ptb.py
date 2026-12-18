"""Deterministic independent sample, using PTB-XL 1.0.3 metadata only. No signal-based selection."""
import ast, csv, hashlib, json, pathlib, sys
root=pathlib.Path(sys.argv[1])
rows=[]
for r in csv.DictReader((root/'ptbxl_database.csv').open(encoding='utf8')):
    if r['validated_by_human']!='True' or not r['age'] or not 18<=float(r['age'])<=90: continue
    if any(r[k].strip() for k in 'baseline_drift static_noise burst_noise electrodes_problems extra_beats pacemaker'.split()): continue
    rows.append(r)
used=set()
out=[]
for code in ['NORM','CRBBB','CLBBB']:
    items=[r for r in rows if ast.literal_eval(r['scp_codes'])=={code:100.0,'SR':0.0}]
    selected=[]
    for r in sorted(items,key=lambda x: hashlib.sha256(('dvk1-'+x['ecg_id']).encode()).hexdigest()):
        if r['patient_id'] in used: continue
        selected.append(dict(code=code,path=r['filename_hr']))
        used.add(r['patient_id'])
        if len(selected)==24: break
    assert len(selected)==24
    out.extend(selected)
(root/'sample.json').write_text(json.dumps(out,indent=2))
