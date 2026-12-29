// V меняй при каждом выпуске. Фото лежат отдельно и повторно не скачиваются: новому фото давай новое имя
const V = 'vkusy-38', IMG = 'vkusy-img';
const FILES = ['./', 'index.html', 'style.css', 'i18n.js', 'lang/en.js', 'lang/de.js', 'data.js', 'calc.js', 'kitchen.js', 'app.js', 'manifest.json', 'icons/180.png', 'icons/192.png', 'icons/512.png',
  ...['ge', 'ru', 'ua', 'kz', 'ar', 'it', 'tr', 'jp', 'mx', 'cn', 'kr', 'th', 'in', 'gr', 'de', 'fr', 'us', 'am', 'az', 'uz', 'by', 'md', 'pl', 'cz', 'hu', 'es', 'pt', 'gb', 'se', 'il', 'ir', 'ma', 'et', 'vn', 'id', 'br', 'pe', 'quick', 'lost', 'names'].map(f => 'recipes/' + f + '.js')];
const PICS = ('adj imer khin khar badr chakh lobio pela tkem tarkh szech ' +
  'shchi olivier vinegret pelmeni stroganov bliny pirozhki syrniki medovik mors borshch varenyky holubtsi kyiv deruny banosh pampushky nalysnyky zapekanka uzvar ' +
  'beshbarmak kuyrdak lagman manty plov samsa baursak sorpa zhent kazshai hummus falafel tabbouleh baba shakshuka lentil kabsa shawarma basbousa limonana ' +
  'qfarsh-2 qballs qeggs qrice qomlet qpasta qpotato qtoast garum libum mersu blancmange sbiten hypocras pudpop chocotaco archdeluxe greenketchup orbitz ' +
  'margherita carbonara bolognese lasagne risotto gnocchi minestrone focaccia tiramisu pannacotta iskender kofte lahmacun pide menemen imambayildi dolma simit baklava ayran ' +
  'ramen maki onigiri teriyaki tonkatsu gyoza okonomiyaki miso jcurry mochi tacos burrito quesadilla enchiladas chili guacamole salsa nachos churros horchata ' +
  'kungpao sweetsour mapo chowmein wonton baozi tomatoegg scallion hotsour eggtart bibimbap bulgogi kimchi jjigae tteokbokki kimbap japchae kfc pajeon hotteok ' +
  'padthai tomyum tomkha greencurry massaman krapow somtam satay friedrice mangorice butterchicken tikka biryani palak dal chana samosa naan raita mangolassi ' +
  'moussaka souvlaki gyros greeksalad tzatziki spanakopita pastitsio avgolemono fasolada loukoumades schnitzel sauerbraten rouladen kaesespaetzle kartoffelsalat reibekuchen currywurst linsensuppe brezel schwarzwald ' +
  'onionsoup quiche bourguignon coqauvin ratatouille gratin croque crepes cremebrulee mousse burger ribs pulledpork maccheese buffalo coleslaw pancakes cheesecake brownies cookies ' +
  'chkmeruli ojakhuri ajapsandali satsivi pkhali chashushuli chikhirtma-2 kubdari mchadi churchkhela okroshka solyanka ukha rassolnik shuba kholodets kotlety grechka napoleon kvas' +
  ' kapusnyak kulish halushky-2 bohrach-2 kruchenyky-2 pechenya coldborshch lvivcheesecake-2 kutia-2 pampukhy kespe shashlik shelpek chebureki achichuk tabanan chakchak kozhe-2 morkovcha dymdama mansaf maqluba fattoush kibbeh kunafa foul mujaddara muhammara koshari manakish' +
  ' parmigiana arancini bruschetta caprese pesto saltimbocca-2 cacioepepe ossobuco cannoli cantucci adana mantytr karniyarik-2 borek kisir gozleme balikekmek ezme sutlac lokum kleftiko-2 stifado saganaki gemista keftedes shrimpsaganaki fava melitzanosalata galaktoboureko-2 portokalopita' +
  ' oyakodon gyudon karaage tempura yakitori udon takoyaki tamagoyaki yakisoba-2 dorayaki pekingduck springrolls charsiu-2 yangzhou dandan beefbroccoli hongshao congee smashedcucumber mooncake samgyetang dakgalbi galbi jajangmyeon sundubu miyeokguk gyeranmari sigeumchi samgyeopsal corndog-2' +
  ' panang redcurry padseeew khaosoi larb gaiyang todman-2 khaomangai cashewchicken thaitea aloogobi-2 dosa korma vindaloo roganjosh paneertikka pakora rajma gulabjamun masalachai pozole tamales chilaquiles elote mole ceviche fajitas carnitas huevosrancheros-2 tresleches' +
  ' koenigsberger-2 maultaschen-3 flammkuchen kartoffelsuppe bratkartoffeln-2 schweinshaxe rotkohl-2 apfelstrudel berliner stollen nicoise-2 moules souffle bouillabaisse cassoulet confit croissant tartetatin-2 eclairs madeleines clamchowder jambalaya-3 friedchicken philly caesar meatloaf-2 cornbread applepie bananabread donuts' +
  ' khorovats pasutstolma harisaam spas ghapama khashlama zhingyalov lavash gata nazook matnakash eech topik sinimanti mshosh ishlikufta panrkhash armpilaf kololak anushabour shahplov piti dushbara dovga kutab-2' +
  ' lyulya saj uchbaji levengi bakupakhlava shekerbura bozbash chobansalat azkuku qogal firni chygyrtma buglama mangalsalat khangal mastava uzshurpa norin mashhurda khanum tukhumbarak chuchvara pumpkinsamsa uznon kovurmalagman' +
  ' bakhsh kazankebab shavlya gumma chakka nishalda halvaitar moshkichiri ugra tashkentsalad draniki machanka kolduny babkaby-2 kletski holodnik krupnikby mokanka vereshchaka gribsoup pyachisto kulaga komy lazanki tsybriki' +
  ' drachena zatirka shchavel buckwheatbliny medapples mamaliga zama placinta sarmale mititei ciorba tochitura ghiveci mujdei vinete cozonac papanasi vertuta chiftele babaneagra gogosi fasolebatuta ardei guguta ostropel' +
  ' bigos pierogi zurek schabowy rosol barszcz kopytka mielone zapiekankapl sernik makowiec paczki faworki szarlotka leniwe zrazypl salatkapl fasolkabret mizeria krokiety svickova knedliky czgulas veproknedlo smazenysyr' +
  ' kulajda cesnecka trdelnik kolache ovocneknedliky utopenci hermelin bramboracka spanelskyptacek-2 kurepaprice babovka buchty moravskyvrabec rajska bublanina gulyas porkolt paprikas halaszle langos toltottkaposzta lecso dobos eszterhazy somloi' +
  ' turoscsusza nokedli rakottkrumpli hortobagyi meggyleves jokai korozott pogacsa gundel brassoi paella tortillaes gazpacho salmorejo bravas croquetas gambas pulpo cremacatalana pantomate fabada albondigas ajoblanco escalivada fideua' +
  ' cocido santiago polloajillo torrijas romesco pasteisnata bacalhaubras caldoverde francesinha bifana arrozpato arrozmarisco cataplana alentejana lagareiro sardinhas pasteisbacalhau piripiri paodelo arrozdoce bacalhaunatas caldeirada ameijoas serradura acorda' +
  ' fishchips shepherdspie yorkshire fullenglish cornishpasty scotchegg toadhole bangers steakpie rarebit scones victoriasponge stickytoffee trifle applecrumble shortbread cullenskink kedgeree coronation bakewell kottbullar gravlax janssons raggmunk skagen' +
  ' kanelbullar semla prinsesstarta kladdkaka artsoppa pyttipanna laxsoppa smorgastarta knackebrod lussekatter hasselback chokladbollar wallenbergare vasterbottenpaj kardemummabullar challah matzoball latkes cholent gefilte kugel tzimmes rugelach babka hamantaschen' +
  ' sufganiyot bagel sabich forshmak choppedliver blintzes brisket knish lekach malabi ghormehsabzi fesenjan tahdig koobideh joojeh zereshkpolo ashreshteh kashkbademjan mirzaghasemi gheymeh tahchin kukusib baghalipolo abgoosht sholehzard' +
  ' mastokhiar shirazi khoreshbademjan barbari adaspolo tagine lambprunes couscous7 harira pastilla zaalouk taktouka chermoula msemen baghrir khobz keftatagine rfissa bissara minttea briouat chebakia kaabghzal carrotma fishtagine' +
  ' injera dorowat misirwat kikalicha shirowat kitfo tibs gomen atakilt berbere niterkibbeh firfir azifa dabo kolo timatim ayib fasolia sambusaet sigawat pho phoga bunbohue banhmi goicuon' +
  ' chagio buncha banhxeo comtam cakho thitkho canhchua boluclac nuoccham goiga caphesua bobun cariga gaxaoxa chechuoi nasigoreng miegoreng rendang sateayam gadogado sotoayam bakso nasikuning sambal tempeorek' +
  ' ayamgoreng ayambakar semur sayurlodeh opor capcay martabak pisanggoreng klepon perkedel feijoada paodequeijo moqueca coxinha brigadeiro beijinho picanha farofa vinagrete limonadabr acaraje bobo galinhada estrogonofe escondidinho' +
  ' pastelbr quindim bolocenoura pudim couve lomosaltado ajigallina causa papahuancaina anticuchos pollobrasa ajiverde arrozchaufa arrozpollope tacutacu seco chupe paparellena tiradito salsacriolla picarones alfajores chichamorada suspiro tallarinesverdes').split(' ').map(f => 'img/' + f + '.jpg');
async function pics() { const c = await caches.open(IMG); for (const p of PICS) if (!await c.match(p)) await c.add(p).catch(() => {});
  const ok = new Set(PICS.map(p => new URL(p, self.registration.scope).href)); for (const k of await c.keys()) if (!ok.has(k.url.split('?')[0])) await c.delete(k); }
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
