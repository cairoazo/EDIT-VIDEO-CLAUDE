"""Writes KLING_PROMPTS.md from shots.json plus the character and start-image prompts below."""
import json,os
H=os.path.dirname(os.path.abspath(__file__)); D=json.load(open(H+'/shots.json'))
ST="Stylised 3D animated family film look, chibi proportions with large heads, big glossy eyes, smooth clay-like skin, chunky fabric textures, soft depth of field, cinematic colour. Not photorealistic. Vertical 9:16."
NEG="photorealistic, live action, extra people, extra fingers, extra limbs, deformed hands, face change, outfit change, morphing, flicker, blurry, low quality, subtitles, captions, changed lettering, watermark, logo, wrong flag, distorted flag"
C={'Arif':"Arif, a cartoon Malay man in his 20s, warm tan skin, black side-swept fringe, thin moustache and tiny goatee, dark brown eyes",
'Mei':"Mei, a cartoon woman in her 20s, light skin, chin-length dark brown bob, round gold glasses, small gold hoop earrings",
'Ravi':"Ravi, a tall cartoon man in his 20s, deep brown skin, curly black hair, short full beard, wide smile",
'Siti':"Siti, a cartoon woman in her 20s, tan skin, pink hijab, long lashes, gentle smile",
'Jai':"Jai, a cartoon man in his 20s, light tan skin, spiky black hair, blue-grey eyes",
'Pak Man':"Pak Man, a cartoon mountain guide in his 60s, brown weathered skin, khaki bucket hat, silver moustache and side hair"}
O={'Arif':("navy sports jersey with yellow block pattern and red and yellow chevron sleeves, dark grey hiking trousers, brown boots, navy backpack with yellow pocket","glossy red hooded rain poncho","red puffer jacket, navy backpack"),
'Mei':("cream t-shirt, brown trousers, tan boots, green and orange backpack","glossy yellow hooded rain poncho","orange puffer jacket, green knitted beanie, green backpack"),
'Ravi':("olive long-sleeve top, blue trousers, red boots, brown backpack","glossy green hooded rain poncho","green puffer jacket, mustard knitted beanie, brown backpack"),
'Siti':("pale pink long-sleeve top, grey trousers, mauve boots, purple backpack","glossy purple hooded rain poncho over the pink hijab","purple puffer jacket, pink hijab, purple backpack"),
'Jai':("dark brown button-up shirt, cream trousers, off-white boots, orange backpack","glossy blue hooded rain poncho","blue puffer jacket, orange backpack"),
'Pak Man':("khaki long-sleeve shirt, dark olive trousers, dark boots, olive backpack, trekking pole","glossy olive hooded rain poncho","dark khaki puffer jacket, bucket hat, olive backpack")}
def who(o,*n): return '; '.join(f"{C[x]}, wearing {O[x][o]}" for x in n)
I={1:"Medium group shot at a misty Malaysian rainforest trailhead in the morning. "+who(0,'Arif','Mei','Ravi','Siti','Jai')+". Arif and Mei hold an open paper route map at the centre front, the others gather behind, everyone looks up in wonder. Golden light beams through tall trees, ferns, fallen leaves.",
2:"Low front view on a jungle trail with tree roots and fallen leaves. "+who(0,'Pak Man','Arif','Siti','Ravi')+". Pak Man leads at the front with his trekking pole, the others follow in a loose line. Tall misty rainforest, light beams, ferns on both sides.",
3:"Eye level at the waterline of a clear tea-coloured jungle river. "+who(0,'Arif','Siti','Jai')+". The three stand thigh-deep in the water holding a rope stretched across the river, Arif in the middle concentrating, Siti worried, Jai smiling. Mossy boulders, white foam, misty rainforest and light beams behind.",
4:"High angle looking down a long aluminium ladder fixed with ropes to a steep muddy jungle slope. "+who(0,'Arif','Mei','Ravi')+". Arif climbs toward the camera at the front, straining, Mei and Ravi climb below him. Ferns on both sides, misty drop below.",
5:"Hikers push through a heavy tropical storm on a flooded jungle trail. "+who(1,'Arif','Siti','Mei','Jai','Pak Man')+". Arif and Siti are at the front shielding their eyes, the others behind. Slanted rain, puddles, shiny wet ponchos, cold blue-grey light.",
6:"Funny moment on a very muddy rainforest trail. "+who(0,'Arif','Jai','Siti','Mei','Ravi')+". Jai is stuck in deep brown mud up to his knees with arms out and a worried face, Arif leans back pulling his hand and laughing, the others laugh behind. Mud on trousers and boots, mud droplets in the air, green misty light.",
7:"Night camp in a rainforest clearing under a full moon and stars. "+who(0,'Arif','Siti','Ravi','Mei')+", without backpacks. The four sit on logs around a small campfire, laughing and warming their hands. Orange and teal tents glow behind, embers rise, warm firelight against deep blue night.",
8:"On an open mountain ridge above the clouds in bright daylight. "+who(2,'Arif','Mei')+". Arif is seen from behind walking up a narrow sandy path and pointing at a broad green mountain peak ahead, Mei turns toward the camera cheering. Low shrubs, golden grass, white clouds in the valley, blue sky.",
9:"Low angle hero shot on a sandy mountain summit in golden morning light. "+who(2,'Arif','Siti','Mei','Ravi')+". Arif stands at the front holding a tall flagpole planted in the ground, one fist raised, a large Malaysian flag waving above: 14 red and white stripes, blue canton, yellow crescent and 14-point star. The others cheer behind him in front of a brown wooden sign with gold letters reading \"GUNUNG TAHAN\". Sea of clouds behind.",
10:"Wide group photo on a sandy mountain summit at golden hour. "+who(2,'Arif','Mei','Ravi','Siti','Jai','Pak Man')+". All six wave and laugh in front of a brown wooden sign with gold letters reading \"GUNUNG TAHAN\", a Malaysian flag on a pole waves beside Arif. Sea of clouds, large clear sky above for a title."}
o=["# Kling prompts: Gunung Tahan, 30 s, 9:16\n","**Fastest route:** image-to-video. Upload `frames/shotXX.png` as the start frame, then paste the video prompt from section 1. You only need sections 2 and 3 if you want Kling to draw its own characters and images.\n",
"**Settings:** 9:16, 5 seconds, one output, then trim to the length shown. Paste the negative prompt into its own field if your Kling model has one.\n","## Negative prompt (all shots)\n",f"```\n{NEG}\n```\n","## 1. Video prompts (image-to-video)\n"]
for s in D['shots']: o+=[f"### Shot {s['n']}: {s['t']} (trim to {s['d']} s)\n",f"Start frame: `frames/shot{s['n']:02d}.png`\n",f"```\n{s['pr']} {D['style']}\n```\n"]
o+=["## 2. Character prompts (text-to-image)\n","Make the trail version first. Use that image as the reference when you make the rain and summit versions, so the face stays the same.\n"]
for n in C:
    o.append(f"### {n}\n")
    for i,l in enumerate(('Trail','Rain','Summit')): o+=[f"{l}:\n",f"```\n{C[n]}, wearing {O[n][i]}. Full body, standing, facing camera, friendly expression, plain warm beige studio background, soft key light. {ST}\n```\n"]
o+=["## 3. Start-image prompts (image generation)\n","Attach the matching character images as references. Check the flag and the sign spelling on shots 9 and 10, because AI models often get both wrong. The rendered frames already have them right.\n"]
for s in D['shots']: o+=[f"### Shot {s['n']}: {s['t']}\n",f"```\n{I[s['n']]} {ST}\n```\n"]
open(H+'/KLING_PROMPTS.md','w').write('\n'.join(o)); print(max(len(x) for x in o))
