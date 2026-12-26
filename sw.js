// V меняй при каждом выпуске. Фото лежат отдельно и повторно не скачиваются: новому фото давай новое имя
const V = 'vkusy-26', IMG = 'vkusy-img';
const FILES = ['./', 'index.html', 'style.css', 'data.js', 'calc.js', 'kitchen.js', 'app.js', 'manifest.json', 'icons/180.png', 'icons/192.png', 'icons/512.png',
  ...['ge', 'ru', 'ua', 'kz', 'ar', 'it', 'tr', 'jp', 'mx', 'cn', 'kr', 'th', 'in', 'gr', 'de', 'fr', 'us', 'quick', 'lost', 'names'].map(f => 'recipes/' + f + '.js')];
const PICS = ('adj imer khin khar badr chakh lobio pela tkem tarkh szech ' +
  'shchi olivier vinegret pelmeni stroganov bliny pirozhki syrniki medovik mors borshch varenyky holubtsi kyiv deruny banosh pampushky nalysnyky zapekanka uzvar ' +
  'beshbarmak kuyrdak lagman manty plov samsa baursak sorpa zhent kazshai hummus falafel tabbouleh baba shakshuka lentil kabsa shawarma basbousa limonana ' +
  'qfarsh qballs qeggs qrice qomlet qpasta qpotato qtoast garum libum mersu blancmange sbiten hypocras pudpop chocotaco archdeluxe greenketchup orbitz ' +
  'margherita carbonara bolognese lasagne risotto gnocchi minestrone focaccia tiramisu pannacotta iskender kofte lahmacun pide menemen imambayildi dolma simit baklava ayran ' +
  'ramen maki onigiri teriyaki tonkatsu gyoza okonomiyaki miso jcurry mochi tacos burrito quesadilla enchiladas chili guacamole salsa nachos churros horchata ' +
  'kungpao sweetsour mapo chowmein wonton baozi tomatoegg scallion hotsour eggtart bibimbap bulgogi kimchi jjigae tteokbokki kimbap japchae kfc pajeon hotteok ' +
  'padthai tomyum tomkha greencurry massaman krapow somtam satay friedrice mangorice butterchicken tikka biryani palak dal chana samosa naan raita mangolassi ' +
  'moussaka souvlaki gyros greeksalad tzatziki spanakopita pastitsio avgolemono fasolada loukoumades schnitzel sauerbraten rouladen kaesespaetzle kartoffelsalat reibekuchen currywurst linsensuppe brezel schwarzwald ' +
  'onionsoup quiche bourguignon coqauvin ratatouille gratin croque crepes cremebrulee mousse burger ribs pulledpork maccheese buffalo coleslaw pancakes cheesecake brownies cookies ' +
  'chkmeruli ojakhuri ajapsandali satsivi pkhali chashushuli chikhirtma kubdari mchadi churchkhela okroshka solyanka ukha rassolnik shuba kholodets kotlety grechka napoleon kvas' +
  ' kapusnyak kulish halushky bohrach kruchenyky pechenya coldborshch lvivcheesecake kutia pampukhy kespe shashlik shelpek chebureki achichuk tabanan chakchak kozhe morkovcha dymdama mansaf maqluba fattoush kibbeh kunafa foul mujaddara muhammara koshari manakish' +
  ' parmigiana arancini bruschetta caprese pesto saltimbocca cacioepepe ossobuco cannoli cantucci adana mantytr karniyarik borek kisir gozleme balikekmek ezme sutlac lokum kleftiko stifado saganaki gemista keftedes shrimpsaganaki fava melitzanosalata galaktoboureko portokalopita' +
  ' oyakodon gyudon karaage tempura yakitori udon takoyaki tamagoyaki yakisoba dorayaki pekingduck springrolls charsiu yangzhou dandan beefbroccoli hongshao congee smashedcucumber mooncake samgyetang dakgalbi galbi jajangmyeon sundubu miyeokguk gyeranmari sigeumchi samgyeopsal corndog' +
  ' panang redcurry padseeew khaosoi larb gaiyang todman khaomangai cashewchicken thaitea aloogobi dosa korma vindaloo roganjosh paneertikka pakora rajma gulabjamun masalachai pozole tamales chilaquiles elote mole ceviche fajitas carnitas huevosrancheros tresleches' +
  ' koenigsberger maultaschen flammkuchen kartoffelsuppe bratkartoffeln schweinshaxe rotkohl apfelstrudel berliner stollen nicoise moules souffle bouillabaisse cassoulet confit croissant tartetatin eclairs madeleines clamchowder jambalaya friedchicken philly caesar meatloaf cornbread applepie bananabread donuts').split(' ').map(f => 'img/' + f + '.jpg');
async function pics() { const c = await caches.open(IMG); for (const p of PICS) if (!await c.match(p)) await c.add(p).catch(() => {}); }
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('vkusy-') && n !== V && n !== IMG).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'pics') e.waitUntil(pics()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const pic = u.pathname.includes('/img/');
  e.respondWith(caches.open(pic ? IMG : V).then(async c => {
    const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r;
    const n = await fetch(e.request); if (pic && n.status === 200) c.put(e.request, n.clone()); return n;
  }));
});
