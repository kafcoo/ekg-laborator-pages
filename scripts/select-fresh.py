"""Choose new patients after excluding all 108 previous patients. No signal reads."""
import ast, csv, hashlib, json, pathlib, re, sys
root=pathlib.Path(sys.argv[1])
dev=json.loads((root/'sample.json').read_text())+json.loads((root/'holdout.json').read_text())
paths={r['path'] for r in dev}
rows=list(csv.DictReader((root/'ptbxl_database.csv').open(encoding='utf8')))
used={r['patient_id'] for r in rows if r['filename_hr'] in paths}
assert len(used)==len(paths)==108
holdout=[]
for code in ['NORM','CRBBB','CLBBB']:
    chosen=[]
    target=4 if code=='CRBBB' else 20
    for r in sorted(rows,key=lambda x: hashlib.sha256(('dvk-newfield-v1-'+x['ecg_id']).encode()).hexdigest()):
        if r['patient_id'] in used or r['validated_by_human']!='True': continue
        if not r['age'] or not 18<=float(r['age'])<=90: continue
        if any(r[k].strip() for k in 'baseline_drift static_noise burst_noise electrodes_problems extra_beats pacemaker'.split()): continue
        if ast.literal_eval(r['scp_codes'])!={code:100.0,'SR':0.0}: continue
        chosen.append(dict(code=code,path=r['filename_hr']))
        used.add(r['patient_id'])
        if len(chosen)==target: break
    assert len(chosen)==target
    holdout.extend(chosen)
assert len(used)==152
(root/'fresh.json').write_text(json.dumps(holdout,indent=2))
with (root/'fresh-urls.txt').open('w') as f:
    for row in holdout:
        p=row['path']
        assert re.fullmatch('records500/[0-9]{5}/[0-9]{5}_hr',p)
        for ext in ['hea','dat']:
            f.write(f'url = "https://physionet.org/files/ptb-xl/1.0.3/{p}.{ext}"\noutput = "{p}.{ext}"\n')
