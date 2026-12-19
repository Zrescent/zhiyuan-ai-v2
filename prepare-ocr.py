import json,subprocess,re,collections,csv,pathlib
root=pathlib.Path(__file__).resolve().parent
s=subprocess.check_output(['git','show','bb5ed28:group-purity/data.ts'],cwd=root).decode()
d=json.loads((root/'mobile/www/data/henan.json').read_text(encoding='utf8'))
catalog={}
for match in re.finditer(r'export const RAW_GROUPS_(\w+).*?= ',s):
  rows=json.JSONDecoder().raw_decode(s[match.end():])[0]
  cat='物理类' if match[1]=='PHYSICS' else '历史类'
  idx=collections.defaultdict(list)
  for r in d['2026'+cat]['rows']:idx[(r[1],r[3][:3])].append(r)
  key=lambda x:(x['college_code'],x['group_code'])
  c=collections.Counter(map(key,rows));q=collections.Counter()
  for x in rows:
   a=idx[key(x)];m=x['majors'];v=[t['plan_count'] for t in m];issues=[]
   if c[key(x)]!=1:issues.append('OCR键重复')
   if not m or not all(type(i)==int and i>0 for i in v) or sum(v)!=x['total_plan']:issues.append('明细人数异常')
   if len(set(t['major_code'] for t in m))!=len(m):issues.append('专业码重复')
   if len(a)!=1:issues.append('本地无唯一对应')
   else:
    r=a[0]
    if r[2]!=x['college_name']:issues.append('校名')
    if str(x['total_plan'])!=r[5]:issues.append('总计划')
    if str(len(m))!=r[9]:issues.append('专业数')
   if not issues and r[3][3:]=='普通组' and x['subject_requirement']=='普通组·'+r[4] and all(t.get('major_name') for t in m):
    catalog[cat+':'+str(r[0])]=[r[1],r[3],x['source'],[[t['major_name'],t['plan_count']] for t in m]]
print(len(catalog))
(root/'mobile/www/data/ocr26.json').write_text(json.dumps(catalog,ensure_ascii=False),encoding='utf8')
