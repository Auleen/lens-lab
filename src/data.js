export const APS=[1.4,1.8,2,2.8,3.5,4,5.6,8,11,16,22]
export const ISOS=[100,200,400,800,1600,3200,6400,12800]
export const SHS=[1000,500,250,125,60,30,15,8,4,2]
export const ZOOMS=[24,28,35,50,70,85]
export const SCENES={lake:{name:'Mountain lake',fp:[.68,.5]},port:{name:'Night portrait',fp:[.5,.47]},forest:{name:'Forest trail',fp:[.55,.65]},street:{name:'City street',fp:[.48,.68]},macro:{name:'Macro flower',fp:[.56,.49]},architecture:{name:'Architecture',fp:[.45,.43]},beach:{name:'Beach sunset',fp:[.65,.58]},desert:{name:'Desert landscape',fp:[.72,.6]},snow:{name:'Snowy mountain',fp:[.5,.54]},wildlife:{name:'Wildlife',fp:[.48,.58]},action:{name:'Sports action',fp:[.43,.55]},stillLife:{name:'Food & still life',fp:[.5,.58]}}
export const LENSES={
 kit:{name:'24-85mm zoom',sub:'f/3.5 kit lens',z:[0,5],min:3.5,vig:.25,ca:0,t:[1,1,1]},
 vint:{name:'50mm vintage',sub:'f/1.4 prime',z:[3,3],min:1.4,vig:.7,ca:2,t:[1.04,1,.92]},
 wide:{name:'24mm wide',sub:'f/2.8 prime',z:[0,0],min:2.8,vig:.45,ca:1.5,t:[1,1,1]},
 port:{name:'85mm portrait',sub:'f/1.8 prime',z:[5,5],min:1.8,vig:.3,ca:.6,t:[1.01,1,.98]}}
export const FILMS={
 none:{name:'No film',spec:'Digital sensor, neutral',c:'#7a8190',desc:'Clean, neutral colour with no grain. A useful baseline for seeing what the camera settings do on their own.',best:'Learning exposure, product shots, anything that needs accurate colour.',sat:1,con:1,lift:0,s:[0,0,0],h:[0,0,0],g:0},
 portra:{name:'Kodak Portra 400',spec:'ISO 400, colour negative',c:'#e0a43a',desc:'Soft, natural colour with gentle contrast and flattering skin tones. Very forgiving if the exposure is a little off.',best:'Portraits, weddings, overcast days and soft light.',sat:.88,con:.94,lift:.035,s:[0,.01,.014],h:[.03,.012,-.012],g:.018},
 ektar:{name:'Kodak Ektar 100',spec:'ISO 100, colour negative',c:'#d4372b',desc:'Extremely fine grain with rich, saturated colour and punchy contrast. Reds and blues stand out strongly.',best:'Landscapes, travel and architecture in bright daylight.',sat:1.5,con:1.18,lift:0,s:[-.005,0,.015],h:[.02,.005,-.01],g:.008},
 gold:{name:'Kodak Gold 200',spec:'ISO 200, colour negative',c:'#e8b100',desc:'Warm, golden tones with a nostalgic family-album feel and moderate grain.',best:'Sunny snapshots, holidays and everyday life.',sat:1.1,con:1.05,lift:.02,s:[.01,.005,-.01],h:[.06,.03,-.04],g:.026},
 ultra:{name:'Kodak UltraMax 400',spec:'ISO 400, colour negative',c:'#2f6fd6',desc:'Bold, warm and lively, with strong colour and visible grain. A dependable all-round everyday film.',best:'Street scenes, travel and casual daylight shooting.',sat:1.28,con:1.1,lift:.015,s:[0,0,.005],h:[.035,.01,-.025],g:.022},
 superia:{name:'Fujifilm Superia 400',spec:'ISO 400, colour negative',c:'#2e9e5b',desc:'Crisp, slightly cool look with pronounced greens and the classic punch of Fuji consumer film.',best:'Street photography, parks, and everyday scenes in mixed light.',sat:1.2,con:1.08,lift:.02,s:[-.015,.015,.005],h:[.01,.012,-.005],g:.024},
 velvia:{name:'Fujifilm Velvia 50',spec:'ISO 50, colour slide',c:'#8a46c4',desc:'Extremely saturated slide film with deep contrast and very fine grain. Unforgiving, so expose carefully.',best:'Landscapes, nature and bright light where you want rich colour.',sat:1.75,con:1.22,lift:0,s:[-.01,0,.03],h:[.01,0,0],g:.006},
 hp5:{name:'Ilford HP5 Plus 400',spec:'ISO 400, black and white',c:'#e6e6e6',mono:1,desc:'Classic black and white with a wide tonal range and bold grain. Handles pushing in dim light very well.',best:'Street, documentary and moody portraits.',sat:0,con:1.2,lift:.02,s:[0,0,0],h:[0,0,0],g:.045},
 cine:{name:'CineStill 800T',spec:'ISO 800, tungsten colour negative',c:'#c8403c',hal:.6,desc:'Tungsten-balanced film that turns cool and teal in daylight, glows warm under artificial light, and adds a red halo around bright highlights.',best:'Night city scenes, neon signs and cinematic portraits.',sat:1.05,con:1.08,lift:.02,s:[-.035,.015,.05],h:[.045,.01,-.04],g:.035}}
