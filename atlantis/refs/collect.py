import json,urllib.request as r,urllib.parse as u,re,time,os
Q={'greek_architecture':'Parthenon Athens facade','bronze_age':'Knossos palace columns','akrotiri_fresco_ship':'Akrotiri ship procession fresco','underwater_ruins':'Pavlopetri underwater','stone_temple':'Temple of Segesta','maritime_city':'Carthage Punic port cothon','gold':'Mask of Agamemnon','statues':'Artemision Bronze','deep_ocean':'deep sea ROV seafloor','underwater_volcanic':'hydrothermal vent black smoker','inscriptions':'Phaistos Disc','linear_b':'Linear B tablet','submerged_street':'Baiae underwater statue','marine_life':'fish school Mediterranean Sea underwater','thera':'Santorini caldera satellite','god_rays':'underwater sun rays'}
H={'User-Agent':'reference-collector/1.0'}
out=[]
os.makedirs('thumbs',exist_ok=True)
for k,q in Q.items():
    try:
        a='https://commons.wikimedia.org/w/api.php?'+u.urlencode(dict(action='query',format='json',generator='search',gsrsearch='filetype:bitmap '+q,gsrnamespace=6,gsrlimit=2,prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=500))
        d=json.load(r.urlopen(r.Request(a,headers=H),timeout=20))
        for p in d.get('query',{}).get('pages',{}).values():
            i=p['imageinfo'][0];m=i['extmetadata'];g=lambda f:re.sub('<[^>]+>','',m.get(f,{}).get('value','')).strip()[:90]
            fn=f"thumbs/{k}_{len(out)}.jpg"
            try: open(fn,'wb').write(r.urlopen(r.Request(i['thumburl'],headers=H),timeout=20).read())
            except Exception as e: fn='';print(k,'thumb',e)
            out.append(dict(cat=k,title=p['title'],page=i['descriptionurl'],artist=g('Artist'),lic=g('LicenseShortName'),file=fn));time.sleep(4)
    except Exception as e: print(k,e); time.sleep(30)
json.dump(out,open('references.json','w'),indent=1,ensure_ascii=False)
for o in out: print(o['cat'],'|',o['title'],'|',o['lic'],'|',o['file'])
