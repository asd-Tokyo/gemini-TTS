// src/runtime/emotion.ts
var emotionNames = ["neutral", "happy", "sad", "angry", "apologetic"];
var neutralBlend = Object.freeze({ neutral: 1, happy: 0, sad: 0, angry: 0, apologetic: 0 });

// src/runtime/latin-words.ts
var ROMAJI_EXCLUDE = "aaa\naachen\naaron\naaronson\naase\naasen\nabadie\nabare\nabasia\nabate\nabbate\nabbie\nabe\nabee\naberration\nabide\nabie\nabode\nabomination\naboodi\naborigine\nabou\nabuse\nachaean\nache\nachebe\nachee\nachene\nachoo\nadage\nadaire\nadame\nadan\nadare\naddeo\naddie\naddition\nade\nadee\naden\nadena\nadenine\nadenosine\nadieu\nadine\nadipose\nado\nadobe\nadoration\nadore\nadoree\nae\naegean\naegon\naerie\naerien\naero\naerogenosa\naeroperu\naffine\nafire\nafonso\nagache\nagain\nagan\nagape\nagate\nage\nagee\nagenda\naggie\nagie\nagitate\nagitation\nagonize\nagora\nagoura\nagouron\nagua\naguado\naguanga\naguayo\nague\naguero\naguirra\naguirre\naharon\naherin\nai\naidan\naide\naiden\naidenn\naiesha\naiken\naikin\naime\naimee\naimetti\naimone\naine\nainge\nainu\naitchison\naja\najami\nakamine\nakao\nake\nakebono\naken\nakkadian\nama\namadea\namadeo\namadou\namandime\namante\namarante\namaze\nambase\nambisone\nambition\nameche\namedee\nameen\namen\namerigo\namerindian\namerine\nameron\namerongen\namide\namidon\namie\namine\nammeen\nammo\nammonia\nammonite\nammunition\namoeba\namorette\namoruso\namperage\nampere\namputate\namputation\namputee\namuse\nanaerobe\nanchorage\nandean\nandera\nandesite\nandie\nandiron\nane\nanemia\nanemone\nanette\nange\nangie\nangina\nanguiano\nanimate\nanimation\nanion\nanise\nanisette\nannamese\nanne\nannese\nannette\nannie\nannotate\nannotation\nanode\nanomie\nanse\nantagonize\nantaya\nante\nantenna\nantennae\nantenne\nantidote\nantigone\nantigua\nantipode\nantisense\nantoine\nantoinette\nantone\nantoniou\nantonsen\nantoon\nanyon\nanyone\naon\naoun\naouzou\napache\napatite\nape\napennine\napi\napo\napogee\naponte\napparition\nappease\nappendage\nappetite\nappointee\narabian\narabie\naragon\naraiza\naran\narapahoe\nare\narea\narena\narenson\nariane\narie\narise\narisen\narison\narone\naronie\naronson\narose\narouse\narrange\narrearage\narreguin\narrieta\narrogate\narroyo\narrupe\naryan\nasea\nashame\nashare\nashe\nasheboro\nashen\nashore\nasia\nasiain\nasian\naside\nasinine\nassante\nassassin\nassassinate\nassassination\nassuage\nassume\nassure\natamian\natcheson\nate\naten\nati\natienza\natocha\naton\natone\natorino\nattache\nattain\nattendee\nattention\nattenuate\nattenuation\nattie\nattire\nattitude\nattune\naube\naubin\naubuchon\nauden\naudette\naudia\naudino\naudio\naudiotape\naudition\naudubon\naue\naufiero\nauge\nauman\naumann\naune\nauntie\naura\nauria\nauriemma\naussie\nauto\nautobon\nautodie\nautoeurope\nautoimmune\nautomata\nautomate\nautomation\nautomaton\nauton\nautotote\nauzenne\nawake\nawaken\nawan\naware\nawoke\naye\nayesha\nayo\nayon\nayotte\nayuso\nazure\nbaa\nbaade\nbabbage\nbabe\nbabette\nbabineau\nbaboon\nbache\nbachera\nbade\nbadeau\nbaden\nbae\nbaeten\nbaeza\nbagan\nbaggage\nbagge\nbaggie\nbaguette\nbahamian\nbahe\nbahena\nbaie\nbain\nbaine\nbainton\nbaise\nbaize\nbake\nbakeman\nbakeware\nbakke\nbamboo\nbame\nbandage\nbane\nbange\nbangee\nbanke\nbanoun\nbanshee\nbao\nbare\nbarentine\nbaribeau\nbarite\nbaritone\nbarone\nbarradino\nbarragan\nbarrage\nbarre\nbarreiro\nbarren\nbarrentine\nbarrette\nbarrie\nbarriere\nbarrineau\nbarrio\nbarrone\nbasara\nbase\nbasehore\nbaseman\nbashore\nbasie\nbasin\nbasore\nbasse\nbassette\nbassoon\nbataan\nbatan\nbate\nbateman\nbateson\nbatie\nbatte\nbaudoin\nbaudouin\nbaun\nbayanjou\nbaye\nbayesian\nbayonne\nbayou\nbazan\nbaze\nbazemore\nbazooka\nbe\nbea\nbeagan\nbeagen\nbeahan\nbeaman\nbeamon\nbean\nbeane\nbeara\nbeare\nbeason\nbeata\nbeaten\nbeatie\nbeato\nbeaton\nbeattie\nbeau\nbeaubien\nbeauchaine\nbeauchemin\nbeauchene\nbeaudette\nbeaudin\nbeaudoin\nbebeau\nbebee\nbeddoe\nbede\nbedizen\nbedore\nbedoya\nbee\nbeebe\nbeede\nbeedie\nbeeman\nbeen\nbeene\nbeenken\nbeese\nbeeson\nbeeton\nbeffa\nbefore\nbegan\nbegeman\nbegonia\nbegotten\nbegue\nbegun\nbeidaihe\nbeige\nbein\nbeine\nbeji\nbekaa\nbeman\nbemoan\nbemuse\nbenedetto\nbeneke\nbenenati\nbenge\nbengoechea\nbenhamou\nbenin\nbenjimen\nbenke\nbenne\nbennette\nbennie\nbennion\nbensenyore\nbente\nbenten\nbentonite\nbenware\nbenzene\nbenzie\nbenzine\nbenzodiazepine\nberadino\nberate\nbere\nberea\nberenson\nberetta\nberezine\nberrie\nberube\nberumen\nbeshara\nbeshore\nbeside\nbesiege\nbesse\nbessette\nbessie\nbessire\nbetake\nbetaseron\nbetide\nbette\nbettenhausen\nbeu\nbeukema\nbeware\nbezaire\nbi\nbiamonte\nbibbee\nbibeau\nbibee\nbiddie\nbide\nbiden\nbieda\nbien\nbieri\nbiggie\nbike\nbikini\nbinette\nbinge\nbinion\nbinnie\nbio\nbiogen\nbiome\nbiondi\nbiotin\nbiotite\nbireme\nbiron\nbirren\nbise\nbison\nbissette\nbissonette\nbissonnette\nbite\nbitesize\nbizarre\nboa\nboake\nboan\nboase\nbobbette\nbobbi\nbobbie\nbobbin\nbobbo\nbobe\nboche\nbodden\nboddie\nbode\nbodeguita\nbodie\nbodine\nboe\nboege\nboeke\nboen\nboese\nboesen\nboffa\nboge\nbogen\nboggan\nbogie\nbogosian\nbogue\nbohanan\nbohannon\nbohanon\nbohemian\nboike\nboise\nboisseau\nbomba\nbommarito\nbonadonna\nbonafide\nbondage\nbonde\nbondi\nbone\nbonfire\nbonine\nbonn\nbonne\nbonneau\nbonnema\nbonnette\nbonnie\nbonnin\nbonomo\nbonsai\nbonta\nbonte\nbontempo\nboo\nbooe\nbooee\nboogie\nbookie\nbookin\nboon\nboone\nboonton\nboose\nboote\nbooten\nbootie\nbooton\nbooze\nbore\nboron\nborosage\nborre\nbose\nboseman\nbosse\nbossen\nbossie\nbotin\nbotta\nbotten\nbottone\nbouche\nbouchie\nboudin\nboudoin\nbougie\nbouie\nbouman\nbourassa\nbouse\nboutin\nbouton\nboutte\nbouza\nboyajian\nboyan\nboye\nboyea\nboyette\nboze\nbozeman\nbozza\nbozzi\nbozzo\nbuche\nbudde\nbuddenhagen\nbuddie\nbue\nbueche\nbuege\nbuena\nbuendia\nbueno\nbufe\nbufete\nbufferin\nbuffone\nbuffoon\nbugaboo\nbugeye\nbugge\nbui\nbuie\nbuikema\nbuisson\nbuitoni\nbun\nbunche\nbunde\nbunge\nbungee\nbunke\nbunnie\nbuntain\nbunte\nbuonanno\nbuono\nbuonomo\nbureau\nburrage\nburrito\nburro\nburundi\nbuse\nbuseman\nbushee\nbusse\nbussie\nbussiere\nbutane\nbutare\nbute\nbuteau\nbutte\nbutton\nbuzze\nbyassee\nbyu\nchabon\nchachere\nchadian\nchae\nchafe\nchafee\nchafete\nchaffee\nchaiken\nchaikin\nchain\nchaise\nchaisson\nchampeau\nchampine\nchampion\nchandon\nchange\nchao\nchaperone\nchapin\nchapoton\nchappie\ncharade\ncharasse\ncharette\ncharon\ncharren\ncharrette\ncharron\nchase\nchasse\nchateau\nchato\nchattahoochee\nchattanooga\nchau\nchaudoin\nchausse\nchaussee\nchayon\nchazen\nchea\ncheane\ncheapen\ncheapo\nchechen\nchee\ncheerio\ncheese\ncheeseman\ncheetan\nchemania\nchemie\nchemise\nchemo\nchenette\ncheramie\ncherie\ncherokee\ncherubini\nchesapeake\ncheshire\ncheuse\ncheyenne\nchi\nchianese\nchiapparone\nchiappone\nchiara\nchiaramonte\nchide\nchieffo\nchien\nchiesa\nchiffon\nchihuahua\nchimayo\nchime\nchimerine\nchimie\nchimpanzee\nchimurenga\nchina\nchinese\nchipote\nchiron\nchiu\nchoate\nchoe\nchoiniere\nchoke\nchombiono\nchonko\nchoo\nchoon\nchoose\nchopin\nchore\nchose\nchosen\nchou\nchuse\nchute\ndaane\ndade\ndado\ndae\ndaemon\ndaewoo\ndafoe\ndagan\ndagon\ndague\ndaido\ndaidone\ndain\ndaini\ndainippon\ndaise\ndaishowa\ndajun\ndake\ndakin\ndamage\ndaman\ndame\ndamian\ndamien\ndaminozide\ndamme\ndamon\ndamone\ndamoose\ndamore\ndana\ndandeneau\ndane\ndanese\ndania\ndanjube\ndannie\ndansereau\ndansie\ndantuono\ndanube\ndao\ndapozzo\ndare\ndaren\ndarienzo\ndase\ndaseke\ndata\ndatabase\ndate\ndau\ndaube\ndaun\ndauria\ndaya\ndayan\ndaye\ndaze\ndea\ndeaden\ndeafen\ndeakin\ndean\ndeana\ndeanda\ndeane\ndeanna\ndease\ndeason\ndeaton\ndebase\ndebate\ndebauche\ndebbie\ndebenedetto\ndebenture\ndebiase\ndebo\ndeboe\ndebona\ndebono\ndebora\ndebose\ndebutante\ndechene\ndechine\ndede\ndee\ndeedee\ndeegan\ndeehan\ndeen\ndeepen\ndeere\ndeese\ndefabio\ndefamation\ndefame\ndefazio\ndefee\ndefense\ndefeo\ndefina\ndefine\ndefinite\ndefinition\ndefino\ndefiore\ndefoe\ndefore\ndefuse\ndegaetano\ndegan\ndegenerate\ndegeneration\ndegennaro\ndegidio\ndeguerin\ndeguire\ndegussa\ndegutare\ndehaan\ndehere\ndehumanization\ndehumanize\ndeike\ndeion\ndejean\ndejonge\ndemaggio\ndemagogue\ndemain\ndemaio\ndeman\ndemaree\ndemaria\ndemarino\ndemario\ndemasi\ndematteo\ndemattia\ndemauro\ndemayo\ndemean\ndementia\ndemeo\ndemeree\ndemise\ndemma\ndemme\ndemon\ndemonization\ndemonize\ndemonte\ndemore\ndemote\ndemotion\ndemure\ndemuro\ndena\ndenarii\ndenaro\ndenature\ndenbo\ndeneau\ndeneen\ndeneke\ndengue\ndenike\ndenio\ndeniro\ndenise\ndenne\ndennie\ndenominate\ndenomination\ndenomme\ndenosse\ndenote\ndense\ndentine\ndentino\ndentition\ndenture\ndenude\ndeo\ndeon\ndepeche\ndepina\ndepinto\ndeponte\ndepose\ndeposition\ndeppe\ndepue\ndeputize\nderamo\nderange\nderen\nderenzo\nderide\nderienzo\nderise\nderision\nderiso\nderoche\nderoo\nderosa\nderose\nderosia\nderouen\nderouin\nderousse\nderuko\ndesanti\ndesantiago\ndesanto\ndesena\ndesensitize\ndeshane\ndesiderata\ndesiderio\ndesimone\ndesio\ndesire\ndesiree\ndesoto\ndesousa\ndesouza\ndetain\ndetainee\ndetamore\ndetente\ndetention\ndeteriorate\ndeterioration\ndetienne\ndetonate\ndetonation\ndetore\ndettore\ndewan\ndeware\ndeyoe\ndiabase\ndiahann\ndiamanta\ndiamante\ndiamono\ndian\ndiana\ndiane\ndianna\ndianne\ndiantonio\ndiario\ndiazo\ndibenedetto\ndibiase\ndibuono\ndido\ndidonna\ndie\ndiede\ndietitian\ndifazio\ndiffee\ndifferentiate\ndifferentiation\ndiffuse\ndiffusion\ndifiore\ndifonzo\ndigaetano\ndigate\ndigeronimo\ndigioia\ndigitize\ndigiuseppe\ndiiorio\ndike\ndikeman\ndimare\ndimatteo\ndimauro\ndime\ndimension\ndimeo\ndiminution\ndimunition\ndin\ndine\ndineen\ndingee\ndinneen\ndinotopia\ndinse\ndiode\ndione\ndionisio\ndionne\ndiorite\ndipiero\ndipierro\ndire\ndirienzo\ndisabuse\ndise\ndisease\ndisengage\ndisharoon\ndisimone\ndisorientation\ndisseminate\ndissemination\ndissension\ndissipate\ndissipation\ndissuade\ndisunion\ndisuse\ndittemore\nditto\ndo\ndoan\ndoane\ndoanna\ndobbie\ndobbin\ndobie\ndoe\ndoeden\ndoege\ndoge\ndoggie\ndoggone\ndoke\ndomain\ndomaine\ndoman\ndomangue\ndome\ndominate\ndomination\ndomine\ndominee\ndomingue\ndomini\ndominion\ndommie\ndonahoe\ndonahoo\ndonahue\ndonate\ndonation\ndonde\ndone\ndonegan\ndonehoo\ndonigan\ndonizetti\ndonn\ndonna\ndonnan\ndonne\ndonnie\ndonoho\ndonohoe\ndonohoo\ndonohue\ndonze\ndoo\ndoogie\ndoonan\ndoose\ndopamine\ndope\ndore\ndorea\ndoreen\ndorena\ndorene\ndorette\ndorie\ndorine\ndorise\ndorrie\ndosage\ndose\ndosie\ndote\ndottie\ndouche\ndougan\ndougie\ndoupe\ndouse\ndoyen\ndoyenne\ndoyon\ndoze\nduan\nduane\ndube\ndubeau\ndubie\nduboise\ndubose\ndubuisson\nduchaine\nduchemin\nduchene\nduchenne\ndude\ndue\nduffee\nduffie\nduhaime\nduhe\ndui\nduke\ndukeman\ndumaine\ndunahoo\ndundee\ndundore\ndune\ndunegan\ndunfee\ndungeon\ndunite\ndunne\ndunshee\nduo\ndupe\ndupee\ndupin\ndurakon\nduran\ndurango\ndurante\nduration\nduree\ndurene\ndurette\ndurie\ndushane\ndusseau\ndyan\ndyana\ndyane\ndyansen\ndyazide\neachan\neade\neadie\neagan\neagen\neagon\neaken\neakin\neamon\neappen\nease\neason\neaten\neaton\neau\nechemende\necho\nedan\neddie\nede\nedema\nedi\nedie\nedinboro\nedition\nedizione\nee\neeo\neerie\neffeminate\neffete\neffie\negan\nege\negge\nego\negon\neiben\neichen\neide\neigen\neike\nein\neinon\neirena\neisai\neisaman\neiseman\neisemann\neisen\neisenman\neisenmann\neisin\neison\neke\nemanate\nemanation\nemeraude\nemerine\neminase\nemirate\nemission\nemme\nemmie\nemogene\nemotion\nempie\nempire\nemu\nende\nendure\nenea\nengage\nenge\nengeman\nengine\nenke\nennea\nennosuke\nenrage\nenroute\nensue\nensure\nentebbe\nentire\nentourage\nenumerate\nenumeration\nenzon\neon\nepa\nepisode\nepitome\nepitomize\nepitope\nerase\nero\nerode\neron\nerosion\nerudite\nerudition\nesau\nessie\netienne\neton\nettie\neu\neuan\neudora\neudosia\neugene\neugenia\neugenie\neugenio\neurasia\neurasian\neure\neuro\neurodebenture\neurofima\neuronote\neurope\neuropean\neuropeenne\neuroyen\neusebio\newan\neye\neyeshade\neyesore\nezoe\nfabian\nfabien\nfade\nfaden\nfae\nfagan\nfagin\nfain\nfaire\nfaison\nfake\nfame\nfamine\nfane\nfanfare\nfannie\nfantasia\nfantasize\nfao\nfarabee\nfarabundo\nfaraone\nfare\nfarese\nfaridoun\nfaro\nfaron\nfarone\nfarren\nfarron\nfarruggia\nfarrugia\nfashion\nfasone\nfate\nfatigue\nfauna\nfaure\nfayanjuu\nfayanne\nfaye\nfayette\nfaze\nfeagan\nfeagin\nfearon\nfeature\nfede\nfederate\nfederation\nfedewa\nfedora\nfee\nfeehan\nfeese\nfeige\nfeigen\nfeigin\nfeinman\nfekete\nfemia\nfeminine\nfemme\nfenian\nfenimore\nfennema\nfennimore\nfeodora\nferebee\nferrandino\nferrante\nferrara\nferrari\nferrario\nferraro\nferre\nferrebee\nferree\nferreiro\nferrentino\nferreri\nferretti\nferrie\nferriera\nferrini\nferrite\nferrone\nfete\nfette\nfeyen\nfide\nfido\nfie\nfiene\nfiero\nfierro\nfife\nfigge\nfiggie\nfigone\nfigueira\nfigueiredo\nfigueredo\nfigueroa\nfiguration\nfigure\nfigurine\nfiji\nfike\nfinanziaria\nfinanziario\nfine\nfinegan\nfineman\nfineran\nfinesse\nfinetune\nfinite\nfinke\nfinne\nfinneran\nfinnie\nfiore\nfire\nfirebase\nfirehouse\nfireman\nfiremen\nfireside\nfisette\nfission\nfissure\nfite\nfoe\nfoia\nfoie\nfondiaria\nfondue\nfone\nfontaine\nfonte\nfontenette\nfonzie\nfoo\nfoodarama\nfoodie\nfoose\nfooshee\nfootage\nfoote\nforage\nforamen\nfore\nforebode\nforee\nforego\nforegone\nforeman\nforemen\nforero\nforesee\nforeseen\nforewoman\nforewomen\nforie\nfoshee\nfosia\nfosse\nfossen\nfouche\nfougere\nfoundation\nfountain\nfountaine\nfouse\nfoushee\nfoye\nfuente\nfugate\nfuge\nfugere\nfugue\nfuke\nfume\nfumigate\nfumigation\nfun\nfungi\nfunke\nfuntime\nfuruta\nfuse\nfusion\nfuture\ngabe\ngabie\ngaddie\ngade\ngae\ngaea\ngaede\ngaeta\ngaetano\ngaffe\ngagan\ngage\ngai\ngaige\ngain\ngamache\ngamage\ngambone\ngame\ngamete\ngammage\ngamunde\ngandee\ngange\nganoe\ngantenbein\ngape\ngarabedian\ngarage\ngaramendi\ngare\ngareau\ngarin\ngarone\ngaroutte\ngarramone\ngarrette\ngarrison\ngase\ngassee\ngate\ngateau\ngatien\ngatorade\ngau\ngauche\ngaudette\ngaudin\ngaudino\ngaudio\ngaudioso\ngauge\ngauguin\ngauna\ngause\ngauze\ngawain\ngaye\ngaze\ngazebo\ngazette\ngeagea\ngean\ngearan\ngearin\ngebbie\ngeddie\ngedeon\ngee\ngeena\ngeenen\ngeesaman\ngeese\ngeeze\ngeiken\ngeiman\ngeise\ngeisen\ngeminate\ngemini\ngemma\ngemme\ngene\ngeneen\ngenera\ngenerate\ngeneration\ngenero\ngenesee\ngenetization\ngenie\ngeniere\ngeno\ngenoese\ngenome\ngenre\ngentian\ngenuine\ngeon\ngere\ngeremia\ngeren\ngerena\ngerome\ngerrie\ngeurin\ngiaimo\ngiammarino\ngiampa\ngiampapa\ngianini\ngianino\ngiannattasio\ngiannetti\ngiannetto\ngiannini\ngiannone\ngiannotti\ngianotti\ngiarratano\ngiarrusso\ngibe\ngibeau\ngide\ngideon\ngiere\ngiese\ngieseke\ngiesen\ngiessen\ngigante\ngiguere\ngimme\ngin\nginnie\ngioia\ngipe\ngiraffe\ngire\ngironde\ngiunta\ngiuseppe\ngo\ngoan\ngoatee\ngobain\ngoben\ngobie\ngoddeau\ngodden\ngodette\ngodine\ngoe\ngoedde\ngoede\ngoeden\ngoeke\ngoeken\ngoeman\ngoen\ngoetabanken\ngoette\ngoffin\ngoggin\ngoheen\ngoizueta\ngonda\ngone\ngongaware\ngonna\ngoo\ngooda\ngoode\ngooden\ngoodie\ngoodin\ngoodine\ngoodison\ngooge\ngoogin\ngookin\ngoon\ngoonan\ngoose\ngoosen\ngoossen\ngootee\ngore\ngoree\ngose\ngoshen\ngossage\ngosse\ngotcha\ngotti\ngouache\ngoude\ngoudeau\ngoudie\ngouge\ngougeon\ngouin\ngousha\ngowan\ngoyette\nguanine\nguano\nguantanamo\nguarani\nguarantee\nguarin\nguarini\nguarino\nguayabera\ngude\nguderian\ngue\nguenette\nguenna\nguerette\nguerin\nguerino\nguerra\nguerre\nguerrera\nguerrero\nguerrette\nguerrieri\nguerriero\nguerrini\ngui\nguiana\nguida\nguide\nguidera\nguidi\nguido\nguidone\nguidotti\nguin\nguinan\nguinarou\nguindon\nguinea\nguinn\nguinta\nguinto\nguion\nguire\nguise\nguitarro\ngumbo\ngun\ngunfire\ngunman\ngunnoe\ngurria\nguru\nguse\nguseman\ngussie\nguyana\nguyette\nguyon\ngyosai\nhaagen\nhaagenson\nhaake\nhaakenson\nhaan\nhaase\nhabibie\nhabitation\nhabyarimana\nhachette\nhade\nhaden\nhadoya\nhaen\nhaese\nhafeman\nhagan\nhage\nhagee\nhageman\nhagemann\nhagen\nhagge\nhague\nhaidee\nhain\nhainan\nhaire\nhaitian\nhaitien\nhake\nhaman\nhamme\nhampe\nhanan\nhane\nhanemann\nhanisee\nhanke\nhanneken\nhanneman\nhannemann\nhannie\nhao\nhapeman\nhappe\nhara\nharangue\nharare\nhare\nharen\nharima\nharo\nharre\nharriette\nharrigan\nharriman\nharrison\nharroun\nharyana\nhasan\nhase\nhaseman\nhashemite\nhate\nhattie\nhaugan\nhauge\nhauke\nhaun\nhauppauge\nhause\nhaute\nhawaiian\nhaye\nhayen\nhayenga\nhazan\nhaze\nhazen\nhe\nheadache\nheaden\nheape\nhearin\nhearon\nhearron\nheaton\nhebe\nhebei\nhedeen\nhee\nheeke\nheekin\nheenan\nheeren\nheese\nhefferan\nhefferon\nhege\nhegeman\nhegge\nheggie\nheide\nheideman\nheidemann\nheiden\nheidi\nheiken\nheikkinen\nheiman\nheimann\nhein\nheine\nheineken\nheineman\nheinemann\nheinen\nheini\nheinke\nheino\nheinonen\nheinze\nheinzen\nheise\nheman\nhematite\nhemme\nhenao\nhenbane\nhendee\nhenehan\nhenhouse\nhenie\nhenion\nhenke\nhenne\nhenneke\nhenneman\nhennepin\nhennessee\nhenrie\nhenriette\nhense\nhenze\nheon\nheppe\nhera\nheradia\nhere\nheredia\nherein\nherendeen\nheretofore\nheritage\nhero\nheroin\nheroine\nheroize\nherre\nherrera\nherriage\nherronimo\nheryana\nhesitate\nhesitation\nhesse\nhessian\nhession\nhessite\nhettie\nhetu\nheuman\nheumann\nheun\nheusen\nheye\nheyen\nhi\nhiaa\nhiaasen\nhide\nhiguera\nhike\nhinde\nhine\nhineman\nhinge\nhinote\nhinze\nhippe\nhippie\nhirabayashi\nhire\nhise\nhite\nhittite\nhoagie\nhoare\nhobbie\nhoben\nhodde\nhoe\nhoen\nhoene\nhoganson\nhogen\nhogenson\nhoggan\nhogge\nhogue\nhohensee\nhokanson\nhoke\nhokenson\nhokkaido\nhokuriku\nhomage\nhome\nhomemade\nhomepage\nhomerun\nhomme\nhomogenization\nhomogenize\nhomosapien\nhonasan\nhondo\nhonduran\nhone\nhonea\nhonn\nhonoraria\nhonore\nhonoree\nhonoria\nhonse\nhonshu\nhoo\nhoochie\nhooge\nhooke\nhoon\nhoopoe\nhoose\nhooten\nhootie\nhooton\nhope\nhoppa\nhoppe\nhoratia\nhoratian\nhoratio\nhorine\nhorizon\nhose\nhosie\nhosoka\nhossain\nhote\nhouchen\nhouchin\nhoude\nhoudini\nhouge\nhougen\nhourigan\nhourihan\nhouse\nhouseman\nhousen\nhouseware\nhouten\nhouze\nhoye\nhuairou\nhuan\nhube\nhuchison\nhuddie\nhue\nhuette\nhuffine\nhuge\nhugette\nhuie\nhuizenga\nhuizinga\nhuman\nhumane\nhumanitarian\nhumanize\nhume\nhunchine\nhundai\nhuneke\nhungarian\nhungate\nhunke\nhunte\nhuntoon\nhupe\nhuron\nhurri\nhuse\nhuseman\nhussain\nhussite\nhutcheon\nhutcheson\nhyakutake\nhyundae\niain\niannone\nibaraki\niberia\niberian\nibogaine\nichiro\nida\nidaho\nide\nidea\nideation\niden\nidenta\nidette\nieee\nige\nigene\nigoe\nigon\nigou\niguana\niie\nikeuchi\nikie\nikon\nimage\nimagination\nimagine\niman\nimbera\nimbibe\nimbue\nimitate\nimitation\nimmature\nimmediate\nimmense\nimmune\nimmunization\nimmunize\nimo\nimogene\nimpasse\nimpassion\nimpede\nimperato\nimperia\nimpinge\nimpose\nimposition\nimpure\nimputation\nimpute\ninane\ninanimate\ninattention\ninaugurate\ninauguration\ninbio\nincheon\ninchoate\nindefinite\nindentation\nindenture\nindie\nindigo\nindite\nindochina\nindochinese\nindonesian\ninfatuate\ninfatuation\ninfinite\ninfuriate\ninfuse\ninfusion\ninge\ningenue\ninhabitation\ninhibition\ninhofe\ninhouse\ninhuman\ninhumane\ninitiate\ninitiation\ninjure\ninmate\ninnate\ninnominate\ninnuendo\ninouye\ninsane\ninseminate\ninsemination\ninshore\ninside\ninsinuate\ninsinuation\ninsure\nintake\nintegon\nintemperate\nintense\nintention\ninteroperate\ninterrante\ninterrogate\ninterrogation\nintimate\nintimation\nintimidate\nintimidation\ninto\nintonation\nintone\nintuition\ninundate\ninundation\ninure\niodide\niodine\niomega\nion\nione\nionization\nionize\niosue\niota\niou\niowa\niowan\nira\nirangate\nirate\nire\nireene\nirene\nireson\nireton\nirette\nirian\nirianese\nirimajiri\niron\nironize\nironside\nironton\nirradiate\nirradiation\nirrigate\nirrigation\nirritate\nirritation\nise\niseman\nisensee\nisetan\nishee\nisidore\nisotope\nissie\nissue\nita\nitemize\niten\niteration\niwai\niwate\niwosaki\nizaguirre\njaan\njade\njadeite\njae\njaffe\njaffee\njahanian\njaime\njaimie\njake\njakie\njameson\njami\njamie\njamieson\njamison\njane\njaneane\njaneiro\njanette\njanie\njaniero\njanine\njanke\njannotta\njapanese\njapanimation\njarema\njarreau\njason\njauregui\njaya\njaye\njazeera\nje\njean\njeana\njeane\njeanerette\njeanette\njeanie\njeanine\njeanne\njeannette\njeannie\njeanpierre\njeansonne\njee\njeeze\njeffe\njejune\njemie\njemmie\njena\njenne\njennette\njennie\njenrette\njeppesen\njere\njeremia\njerome\njerrie\njessamine\njesse\njessee\njessie\njette\njettison\njibe\njie\njimmie\njoakima\njoan\njoanie\njoanne\njoanou\njoao\njobe\njobete\njodie\njoe\njoette\njoffe\njohannesen\njohannessen\njoie\njoke\njonassen\njone\njonn\njonson\njonsson\njoo\njoon\njosette\njosie\njoye\njoyoni\njuan\njuana\njude\njudea\njudie\njudishe\njue\njuenemann\njuge\njujube\njuke\njumbo\njuneau\njunette\njunge\njunine\njunkie\njunta\njuppe\njure\njute\nkade\nkaden\nkagan\nkageyama\nkagin\nkaine\nkairamo\nkaisha\nkakuei\nkaman\nkamikaze\nkampe\nkane\nkangaroo\nkanipe\nkankakee\nkanne\nkanode\nkarajan\nkaran\nkaribu\nkarino\nkaron\nkaroun\nkase\nkaseman\nkasese\nkashoggi\nkate\nkaten\nkati\nkatie\nkaunda\nkauppi\nkawamura\nkayapo\nkaye\nkazarian\nkazee\nkazin\nkazoo\nkea\nkeagan\nkean\nkeane\nkeaton\nkee\nkeefe\nkeeffe\nkeegan\nkeehan\nkeen\nkeena\nkeenan\nkeene\nkeeran\nkeese\nkeesee\nkeeton\nkehoe\nkeidanren\nkeiretsu\nkeisei\nkeisuke\nkeizai\nkempe\nkenai\nkenan\nkenmare\nkenmore\nkennemore\nkeno\nkenosha\nkenzie\nkeo\nkeohane\nkerosene\nkeshishian\nketchie\nketone\nketou\nkeune\nkewaunee\nkeye\nkibbe\nkibbee\nkidde\nkiddie\nkienan\nkiene\nkieran\nkikatte\nkime\nkinase\nkineta\nkinion\nkinkade\nkinne\nkinnie\nkinzie\nkisamore\nkise\nkishore\nkissane\nkissee\nkissimmee\nkitchen\nkitchenette\nkitchenware\nkite\nkittiwake\nkobe\nkochan\nkoeki\nkoen\nkoeneman\nkoenen\nkoeppe\nkoeppen\nkoike\nkoke\nkokusai\nkondo\nkonen\nkonishiroku\nkonzen\nkonzi\nkoo\nkooi\nkooiman\nkooken\nkoon\nkoone\nkope\nkopera\nkoppe\nkoppen\nkoranda\nkorea\nkoreagate\nkorean\nkorona\nkosanke\nkote\nkouba\nkourou\nkouyate\nkowabunga\nkuan\nkube\nkubena\nkuennen\nkuiken\nkumbaya\nkume\nkumouri\nkunde\nkunze\nkuroda\nkuse\nkuwaiti\nkyoshi\nkyoto\nmaassen\nmabe\nmabee\nmabie\nmabon\nmachain\nmache\nmachete\nmachination\nmachine\nmachinea\nmachinegun\nmadame\nmadan\nmaddie\nmade\nmadeira\nmaden\nmadere\nmae\nmaeda\nmaekawa\nmaese\nmaffei\nmaffeo\nmagan\nmagarian\nmagazine\nmagee\nmagenta\nmaggie\nmagie\nmagiera\nmagoon\nmaguire\nmahan\nmahe\nmahen\nmaheu\nmahon\nmahone\nmahurin\nmaida\nmaiden\nmaidie\nmaimone\nmain\nmaine\nmaino\nmaintain\nmaio\nmaione\nmaire\nmaisano\nmaisie\nmaison\nmaiti\nmaize\nmaiziere\nmajette\nmajeure\nmajoritarian\nmake\nmamie\nmamone\nmanage\nmanagua\nmanasion\nmanatee\nmandarine\nmandate\nmandie\nmane\nmanette\nmanganese\nmange\nmangiapane\nmangieri\nmangine\nmangione\nmangone\nmangueira\nmania\nmanion\nmanke\nmanmade\nmanne\nmannie\nmannion\nmanoogian\nmanseau\nmansion\nmansueto\nmantei\nmantia\nmantione\nmanumission\nmanure\nmanwarren\nmanzione\nmaori\nmarabou\nmaranon\nmarantette\nmare\nmarean\nmarette\nmarian\nmariana\nmarianne\nmariano\nmarien\nmarienbonn\nmarietta\nmariette\nmarijuana\nmarina\nmarinade\nmarinate\nmarine\nmarineau\nmarion\nmaritime\nmarogen\nmarone\nmaronite\nmaroon\nmarose\nmarotta\nmarotte\nmarriage\nmarron\nmarrone\nmarrou\nmaruyu\nmaryann\nmaryanne\nmason\nmasone\nmasonite\nmassage\nmasse\nmassie\nmassieu\nmatabane\nmatarese\nmate\nmatewan\nmatinee\nmation\nmatisse\nmatte\nmattea\nmattei\nmatterease\nmatteson\nmattie\nmattoon\nmaturation\nmature\nmaude\nmaue\nmaugeri\nmaumee\nmauna\nmaune\nmaupin\nmaura\nmaureen\nmaurie\nmaurin\nmaurine\nmaurita\nmauritania\nmaurizio\nmauro\nmaute\nmayan\nmaye\nmayeda\nmayo\nmayon\nmayonnaise\nmayotte\nmaze\nmazeika\nmazie\nmazone\nmazzeo\nmazzie\nmazzone\nmazzorana\nmba\nmbira\nme\nmea\nmeade\nmeakin\nmean\nmeantime\nmeara\nmease\nmeasure\nmebane\nmechanization\nmechanize\nmeche\nmedea\nmedia\nmedian\nmediate\nmediation\nmedimmune\nmeditate\nmeditation\nmediterranean\nmedusa\nmee\nmeegan\nmeehan\nmeenan\nmeese\nmegahouse\nmegee\nmein\nmeine\nmeineke\nmeinen\nmeinke\nmeise\nmeishan\nmeme\nmemorize\nmena\nmenagerie\nmende\nmendieta\nmendonsa\nmenefee\nmenge\nmenhaden\nmenia\nmenifee\nmenke\nmenne\nmennenga\nmennonite\nmenopause\nmenoyo\nmente\nmention\nmenu\nmenze\nmenzie\nmenzione\nmeo\nmeranda\nmere\nmerendino\nmerengue\nmeridian\nmeridien\nmerino\nmerrie\nmeson\nmesopotamia\nmesopotamian\nmessage\nmessamore\nmessiaen\nmessina\nmessineo\nmetagogue\nmetairie\nmete\nmeteorite\nmette\nmeuse\nmezzanine\nmiami\nmiara\nmichie\nmichigan\nmiedema\nmien\nmieno\nmiera\nmiesse\nmike\nmime\nmimosa\nminasian\nminassian\nminatome\nmindanao\nminden\nmine\nminea\nmineau\nminehan\nmineo\nminette\nminge\nminiature\nminiaturization\nminiaturize\nminimize\nminion\nminke\nminnesota\nminnetonka\nminnie\nminogue\nminorite\nmintage\nminute\nminuteman\nminutemen\nminutiae\nmione\nmirage\nmire\nmiseration\nmishawaka\nmishoe\nmissie\nmission\nmississauga\nmissouri\nmissourian\nmisuse\nmite\nmitigate\nmitigation\nmize\nmizen\nmme\nmoami\nmoan\nmobe\nmode\nmoderate\nmoderation\nmodine\nmodisette\nmoede\nmoen\nmoesha\nmoffa\nmogensen\nmoise\nmoishe\nmoke\nmokoena\nmombasa\nmomma\nmonagene\nmonahan\nmonda\nmondadori\nmonde\nmondeo\nmondo\nmone\nmonetize\nmonette\nmongan\nmonge\nmongeau\nmongeon\nmongoose\nmongosutu\nmonieson\nmonje\nmonkee\nmonn\nmonnin\nmononokai\nmonosaccharide\nmonotone\nmonro\nmonroe\nmonsanto\nmonsen\nmonson\nmonsoon\nmontage\nmontagu\nmontague\nmontana\nmontanan\nmontante\nmontazeri\nmonte\nmonteagudo\nmontedison\nmontee\nmontefiore\nmontego\nmonteiro\nmontejano\nmontemarano\nmontemurro\nmontero\nmontessori\nmontezuma\nmonti\nmontie\nmontien\nmontone\nmontoya\nmonzo\nmonzonite\nmoo\nmoodie\nmoon\nmoone\nmoonie\nmoonshine\nmooradian\nmoore\nmoorehouse\nmoosa\nmoose\nmope\nmorain\nmoraine\nmorante\nmore\nmorea\nmoreau\nmoree\nmoreen\nmorehouse\nmoreira\nmorejon\nmoreman\nmoreton\nmorine\nmorisette\nmorissette\nmoroni\nmorose\nmorrie\nmorrisette\nmorrissette\nmorrone\nmose\nmoseman\nmosie\nmosinee\nmote\nmotion\nmotoren\nmotorize\nmotte\nmoua\nmoue\nmountain\nmountainside\nmouradian\nmouse\nmoussa\nmoussaka\nmousse\nmousseau\nmouton\nmouzon\nmoya\nmoye\nmozee\nmozena\nmuegge\nmuenchen\nmuffin\nmuise\nmujahadeen\nmujahedeen\nmujahideen\nmumme\nmunchausen\nmundane\nmundie\nmungia\nmunition\nmunroe\nmuntean\nmuoio\nmurai\nmuranaga\nmurano\nmurase\nmurayama\nmurine\nmurree\nmurren\nmurrie\nmurrieta\nmurrin\nmusante\nmuse\nmusee\nmutate\nmutation\nmute\nmutton\nmyopia\nmyosin\nnaan\nnadeau\nnadein\nnaderite\nnadia\nnadine\nnagin\nnaidoo\nnaiman\nnaira\nnajarian\nnakasone\nname\nnamesake\nnandaime\nnanette\nnapea\nnaramore\nnarayanan\nnarita\nnarramore\nnarrate\nnarration\nnase\nnassau\nnatan\nnate\nnation\nnattie\nnature\nnau\nnausea\nnauseate\nnazarian\nnba\nndau\nnease\nnedeau\nnee\nneeman\nneenan\nneese\nneeson\nnegate\nnegation\nnegotiate\nnegotiation\nneiman\nnein\nneira\nneisen\nnekoosa\nnematode\nnemean\nneon\nneonazi\nnepa\nnerine\nnerone\nnessen\nnessie\nnettie\nneu\nneue\nneuman\nneumann\nneupogen\nneuro\nneuron\nngema\nngo\nngueppe\nniagara\nnibbe\nniche\nnie\nnieman\nniemann\nniemi\nniese\nniesen\nnifedipine\nnigeria\nnigerian\nnihon\nnike\nnikou\nnine\nnineteen\nninette\nninneman\nnintendo\nniobite\nnipon\nnippondenso\nnite\nno\nnoaa\nnoami\nnobbe\nnode\nnodine\nnoe\nnoise\nnome\nnominate\nnomination\nnominee\nnondefense\nnone\nnonhuman\nnonie\nnonroman\nnonsense\nnonunion\nnoon\nnoonan\nnoone\nnoontime\nnoose\nnope\nnoreen\nnorrie\nnose\nnotation\nnote\nnoteware\nnotion\nnottage\nnotte\nnoun\nnpu\nnude\nnuke\nnumerate\nnumia\nnun\nnunsense\nnurre\nnute\nnutone\noakite\noana\nobanion\nobenchain\nobenshain\nobese\nobie\noboe\nodaiko\nodden\node\nodea\nodette\nodiaun\nodonohue\noeien\noffense\noh\nohanesian\nohanian\nohare\nohio\nohioan\nohmae\noie\noien\nokane\nokasan\nokeechobee\nokeefe\nokeeffe\noken\nokeson\nokie\nomeara\nomission\nonate\none\noneida\nonetime\nonion\nonken\nonnen\nonni\nonno\nonomatopeia\nonondaga\nonshore\nonsite\nontario\nonto\nooh\noona\noooh\nooten\nooze\nopen\nopenai\nopera\noperan\noperandi\noperate\noperation\nopere\noperetta\nopiate\nopie\nopine\nopinion\nopinionate\noppose\nopposite\nopposition\norange\norangutan\norasure\noration\nore\norea\norientation\norigin\noriginate\norigination\norinda\nosage\nosaka\nosake\nose\noseguera\noshea\nosika\nossa\nossetia\nossetian\notaiba\notiose\nottawa\notte\notten\nottesen\notteson\notto\nottoman\nottosen\nottoson\nou\nouaga\nouagadougou\noui\nouimette\nouseba\noutage\nouten\noutokumpu\noutta\nouttake\noutten\noye\noyen\nozanne\nozone\nozzie\npaape\npaden\npae\npaean\npagan\npage\npagette\npagination\npaige\npain\npaino\npaiute\npake\npamperin\npanache\npanamanian\npane\npaniagua\npanmure\npannone\npanozzo\npantomime\npao\npaone\npaparazzi\npapaya\npapazian\npape\npapineau\npappadio\nparachute\nparade\nparadee\nparadise\nparaffin\nparagon\nparaguayan\nparamore\nparanoia\nparasite\nparatore\nparazoa\npare\nparentage\nparente\nparenteau\npareti\nparetti\npariagua\nparise\npariseau\nparisian\nparisienne\nparizeau\nparramore\npasion\npassafiume\npassage\npassante\npasse\npassion\npassionate\npatane\npatasse\npate\npatenaude\npatese\npatio\npattee\npatteson\npattie\npause\npayan\npaye\npayee\npayette\npea\npeaden\npeake\npease\npebereau\npeddie\npee\npeedin\npeerage\npeete\npeggie\npeguero\npeine\npekin\npenguin\npenikese\npennie\npennsauken\npenrose\npense\npension\npentamidine\npentane\npeon\npeoria\npepitone\npepperoni\npera\nperagine\nperaino\nperaza\nperazzo\npere\nperea\npereda\npereira\nperera\nperetti\nperigo\nperiman\nperin\nperine\nperini\nperino\nperon\nperona\nperone\nperotti\nperra\nperreira\nperren\nperretta\nperretti\nperri\nperrigo\nperrine\nperrino\nperro\nperrodin\nperrone\nperrotta\nperrotti\nperrotto\nperu\nperugia\nperugini\nperuse\nperusse\nperuzzi\npetain\npete\npetie\npetite\npetition\npeto\npettee\npettie\npettine\npettitte\npeyote\npi\npiche\npichette\npie\npiechota\npienta\npierette\npieri\npierie\npierini\npiero\npieroni\npierotti\npierre\npierro\npierron\npiette\npigeon\npiggee\npigue\npike\npine\npineau\npineiro\npineo\npinette\npingitore\npinheiro\npinion\npinkie\npinneo\npion\npipe\npipette\npipitone\npiraino\npirate\npirie\npirone\npirouette\npirozzi\npirrone\npizza\npizzeria\npoage\npoche\npoe\npoggi\npogue\npoinsettia\npointe\npointenoire\npoise\npoison\npoke\npombo\npomerania\npomeranian\npomodoro\npompa\npompano\npompeo\npompidou\npompon\nponchan\nponderosa\npondimin\nponte\nponti\nponto\nponton\npontoon\nponzetti\nponzi\nponzio\nponzo\npoo\npooh\npookie\npoon\npoore\npope\npopeye\npoppa\npoppe\npoppea\npoppen\npore\npose\nposition\nposse\npossession\npotage\npotato\npotatoe\npote\npoteete\npotentate\npotion\npottage\npou\npoundage\npoussin\npousson\npozzi\npuche\npuente\npuipoe\npuke\npuma\npun\npure\npuree\npuritan\npute\nraabe\nrabbi\nrabe\nrabideau\nrabine\nradde\nraden\nradiate\nradiation\nradio\nradioman\nradon\nrae\nrafe\nrafuse\nragain\nragan\nrage\nragone\nragonese\nrague\nrahe\nraia\nraiche\nraiko\nraimo\nraimondi\nraimondo\nrain\nraina\nraine\nraineri\nrainie\nrainman\nrainone\nraise\nraisin\nraison\nraissa\nrake\nramage\nrambeau\nramen\nramo\nramonda\nramone\nrampage\nrandomize\nranee\nrange\nrangoon\nranke\nrankine\nransome\nransone\nrao\nrape\nrappe\nrare\nraritan\nrase\nrasorite\nrate\nratieni\nratio\nration\nratte\nratterree\nraun\nraya\nraye\nrayon\nraze\nre\nrea\nreade\nreagan\nreaganite\nreagen\nrearrange\nrease\nreason\nreassume\nreassure\nreatta\nreaume\nreawaken\nreba\nrebate\nrebbe\nrebeka\nrebekka\nrebo\nrebuke\nredefine\nredefinition\nredeposition\nredeye\nrediffusion\nredo\nredondo\nredone\nree\nreeche\nreen\nreese\nreferee\nreferenda\nrefine\nrefuge\nrefugee\nrefuse\nrefutation\nrefute\nregain\nregan\nregenerate\nregeneration\nregeneron\nreggae\nreggaeton\nreggie\nregie\nregime\nregimen\nregimentation\nregina\nregion\nreha\nrehire\nreiche\nreiman\nreimann\nreimpose\nreimposition\nreine\nreineke\nreinke\nreinsure\nreise\nreisen\nreissue\nreitan\nreiten\nreitera\nreiterate\nreiteration\nrejoin\nremade\nremain\nremake\nremarriage\nremediate\nremediation\nremigio\nremission\nremme\nremote\nrempe\nremunerate\nremuneration\nrename\nrende\nrendition\nreneau\nrenee\nrenegade\nrenege\nrenegotiate\nrenegotiation\nrenehan\nrenin\nrenne\nrennie\nrenominate\nrenomination\nreo\nreopen\nreorientate\nreparation\nrepetition\nrepo\nreponse\nrepose\nreposition\nrepossession\nrepudiate\nrepudiation\nreputation\nrepute\nreroute\nrerun\nresende\nreshape\nreside\nresidue\nresin\nreso\nresonate\nresseguie\nresume\nretain\nretake\nretaken\nretention\nretina\nretinue\nretire\nretiree\nreuben\nreunion\nreunite\nreuse\nribaudo\nribbon\nribeiro\nriche\nrichesin\nricheson\nrichie\nride\nrideau\nriden\nriebe\nrieben\nriede\nriege\nrieke\nrieken\nrieman\nriemann\nriendeau\nriepe\nriese\nriesen\nrife\nriffe\nriha\nrike\nrime\nrinaudo\nrine\nringe\nringeisen\nringuette\nrinke\nrinse\nripe\nripen\nrippe\nrippee\nrippeon\nrippetoe\nrise\nrisen\nrisin\nrisse\nritchie\nrite\nrittenhouse\nriunite\nroache\nroadie\nroan\nroane\nroanna\nroanoke\nrobaina\nrobbe\nrobbie\nrobbin\nrobe\nrobeson\nrobideau\nrobie\nrobinette\nrobinson\nrobison\nroche\nrochette\nrochon\nrodden\nroddie\nrode\nrodeo\nrodime\nrodine\nroe\nroehi\nroese\nroffe\nrogaine\nrogge\nroggio\nrogue\nrohe\nromain\nromaine\nromanian\nromanone\nrome\nromine\nronda\nrondeau\nrondon\nrondonia\nrone\nronko\nronna\nronne\nronnie\nronson\nroode\nrooke\nrookie\nroome\nroommate\nroone\nroope\nroosa\nroose\nrope\nrorie\nrosanne\nrose\nroseanne\nroseate\nroseboro\nroseman\nrosemarie\nrosenau\nrosene\nrosenshine\nrosete\nrosette\nrosie\nrosin\nrosine\nrosse\nrossie\nrossin\nrosson\nrotate\nrotation\nrote\nrotea\nrotisserie\nrotunda\nrouge\nrougeau\nroukema\nroupe\nrouse\nrousse\nrousseau\nroussin\nroute\nroutine\nrouton\nrowaine\nroye\nrozema\nrozen\nrozzi\nruane\nrubberize\nrube\nrubie\nrude\nrudeen\nrudie\nrue\nrufe\nruge\nruggieri\nruggiero\nruhe\nruin\nrumage\nrumania\nrumanian\nruminate\nrumination\nrummage\nrumore\nrun\nrunde\nrune\nrunge\nrunion\nrunnion\nrunte\nrupe\nrupee\nruppe\nruritania\nruse\nrusse\nrussia\nrussian\nrussomanno\nrutabaga\nryan\nryanodine\nryon\nsaari\nsaarinen\nsaatchi\nsaban\nsabatine\nsabaudia\nsabena\nsabin\nsabine\nsabotage\nsabourin\nsaccharin\nsaccharine\nsadao\nsadie\nsado\nsaechao\nsaehan\nsafe\nsafehouse\nsafian\nsafire\nsagan\nsage\nsaggese\nsago\nsaguaro\nsahagian\nsahara\nsaia\nsaidan\nsaigon\nsaiki\nsain\nsainato\nsaindon\nsaine\nsaipan\nsaison\nsaito\nsaitta\nsakigake\nsamaniego\nsamaria\nsamaritan\nsame\nsammie\nsampere\nsandage\nsande\nsandeen\nsandie\nsandose\nsane\nsanguine\nsanguinetti\nsanitation\nsanitize\nsankei\nsanko\nsansone\nsantayana\nsanterre\nsantia\nsantone\nsantore\nsanyo\nsanzone\nsao\nsaone\nsaouma\nsapien\nsapienza\nsapone\nsarabia\nsarafian\nsarage\nsarandon\nsarasin\nsarasota\nsaratoga\nsarazen\nsare\nsarene\nsarette\nsarine\nsarokin\nsasseen\nsassone\nsassoon\nsassou\nsassounguesso\nsate\nsatin\nsatire\nsatirize\nsaturate\nsaturation\nsaudiization\nsauna\nsauro\nsausage\nsause\nsaute\nsawaya\nsaye\nsea\nseabee\nseaga\nseagate\nseago\nseaman\nseamen\nseamon\nsean\nsease\nseashore\nseaside\nseason\nseato\nseaton\nsedate\nsedation\nsedimentation\nsedition\nsedore\nsee\nseehusen\nseema\nseeman\nseemann\nseen\nseepage\nseese\nseetin\nseeton\nsege\nsego\nsegue\nseguin\nseide\nseiden\nseife\nseige\nsein\nseine\nseiyu\nseize\nseizure\nsema\nseman\nsemen\nsemien\nseminarian\nseminario\nsemite\nsenate\nsenatore\nsenese\nsenne\nsenora\nsensation\nsense\nsensitize\nseparate\nseparation\nsepe\nsepia\nserafina\nserafine\nserafini\nserafino\nseratonin\nsere\nserenade\nserene\nserino\nserio\nserono\nserota\nserotonin\nserrano\nserranto\nserrao\nserrate\nserrato\nserratore\nsesame\nsese\nsession\nseton\nsette\nsewage\nshade\nshadoan\nshaheen\nshaiken\nshain\nshaine\nshake\nshaken\nshaman\nshame\nshampine\nshampoo\nshane\nshao\nshape\nshapero\nsharaa\nshare\nshareware\nshashoua\nshaun\nshauna\nshe\nshea\nsheahan\nshean\nshearin\nshearon\nshearouse\nsheba\nsheehan\nsheen\nsheena\nsheeran\nsheerin\nshehane\nshein\nshema\nshemona\nshena\nsheneman\nshere\nsheree\nsherrie\nshigekuni\nshiite\nshimone\nshinbein\nshinbone\nshine\nshipe\nshippee\nshire\nshirone\nshobe\nshoe\nshoemake\nshoemate\nshoen\nshoeshine\nshon\nshone\nshonka\nshoo\nshooshan\nshope\nshoppe\nshore\nshoshone\nshoun\nshoupe\nshouse\nshue\nshumake\nshumate\nshun\nshupe\nshure\nshute\nsiamese\nsibbie\nsiberia\nsiberian\nsichuan\nside\nsideman\nsidon\nsie\nsiebe\nsieben\nsiegan\nsiege\nsieja\nsiemon\nsiese\nsikkema\nsimenson\nsimeon\nsimeone\nsimien\nsimion\nsimione\nsimone\nsimoneau\nsimonette\nsimonsson\nsimonton\nsinai\nsingapore\nsingaporean\nsinge\nsinise\nsino\nsipe\nsire\nsiren\nsirohi\nsirrine\nsisemore\nsissie\nsite\nsituate\nsituation\nsize\nsizemore\nso\nsodomize\nsoerensen\nsofie\nsohio\nsoiree\nsome\nsomeone\nsometime\nsomma\nsomme\nsonia\nsonn\nsonne\nsonnen\nsonrise\nsoo\nsoohoo\nsoon\nsope\nsore\nsorensen\nsorento\nsosebee\nsousa\nsouto\nsouza\nsoya\nsuasion\nsuazo\nsudan\nsudanese\nsudden\nsue\nsuede\nsuen\nsuffuse\nsuire\nsuisse\nsuite\nsumeria\nsummarize\nsummation\nsummon\nsun\nsundae\nsunde\nsundeen\nsunfire\nsunken\nsunobe\nsunrise\nsunshine\nsuntan\nsupabase\nsuperimpose\nsupine\nsuppose\nsupposition\nsure\nsurette\nsuriname\nsurrette\nsurrogate\nsurrogation\nsusanne\nsusette\nsusie\nsuture\nsuzanne\nsuzette\nsuzie\ntaaffe\ntabone\ntaboo\ntaddei\ntaddeo\ntaegu\ntaewoo\ntaffe\ntafoya\ntagge\ntague\ntahoe\ntaibi\ntaiko\ntaite\ntaiwanese\ntake\ntaken\ntakeshima\ntaketomi\ntambourine\ntame\ntammie\ntandoori\ntange\ntangeman\ntangerine\ntania\ntanke\ntanzanian\ntape\ntapeie\ntapie\ntappe\ntassone\ntattoo\ntaube\ntauke\ntaunton\ntea\nteague\nteahan\nteammate\nteare\ntease\nteason\nteate\ntebbe\ntebeau\ntechie\nteddie\ntee\nteehan\nteen\nteena\nteenage\nteenie\ntegge\nteheran\nteherani\nteige\nteigen\ntejera\ntejon\ntemme\ntempe\ntempera\ntemperate\ntemperature\ntempore\ntemporize\ntennessean\ntennessee\ntenore\ntense\ntension\ntenure\nteodoro\ntepe\nterada\nterentia\nteresa\nterese\nteresi\nteresita\nteressa\ntereza\nterra\nterrain\nterrana\nterrano\nterrasi\nterrebonne\nterrie\nterrito\nterrorize\ntese\ntesoriero\ntessie\ntessitore\ntete\nteton\ntian\ntiananmen\ntiara\ntibbie\ntiberia\ntiberio\ntiberon\ntide\ntie\ntiede\ntiedeman\ntiedemann\ntiein\ntieken\ntieman\ntiemann\ntien\ntienanmen\ntieu\ntigue\ntijuana\ntike\ntiman\ntime\ntimeshare\ntimezone\ntimme\ntimmie\ntimon\ntimorese\ntimpe\ntimpone\ntin\ntine\ntinge\ntippie\ntirade\ntirane\ntire\ntiresome\ntirone\ntissue\ntitan\ntitanate\ntitania\ntitian\ntitone\nto\ntobago\ntobe\ntobiason\ntobie\ntodo\ntoe\ntoffee\ntoken\ntokkin\ntokuo\ntokyo\ntomasine\ntomatino\ntomato\ntomatoe\ntome\ntomei\ntomeo\ntommie\ntompane\ntonawanda\ntonda\ntone\ntonegawa\ntonge\ntongue\ntonie\ntonite\ntonka\ntonkin\ntonn\ntonnage\ntonne\ntonnesen\ntonti\ntonto\ntonya\ntoo\ntoobin\ntooke\ntooman\ntoon\ntoone\ntoote\ntope\ntopeka\ntopekan\ntopete\ntoppin\ntorain\ntore\ntorie\ntoronto\ntorosian\ntorre\ntorrejon\ntorreon\ntote\ntotten\ntotton\ntouche\ntouchette\ntoupee\ntoupin\ntourangeau\ntourette\ntouro\ntoussie\ntoya\ntoye\ntoyoo\ntozzi\ntsuneo\ntuba\ntube\ntude\ntue\ntuite\ntuition\ntuna\ntunde\ntune\ntungate\ntunisia\ntuomi\nture\nturenne\nturrentine\ntyo\nubuntu\nude\nuemura\nufo\nui\nukase\numpire\nun\nunaware\nunbeaten\nunbutton\nunderage\nunderinsure\nunderrate\nunderuse\nundine\nundo\nundone\nundue\nunease\nuneo\nunforeseen\nunhinge\nunimate\nunimation\nunimedia\nunion\nunionization\nunionize\nunison\nunitarian\nunite\nunmade\nunmanage\nunrein\nunrue\nunsafe\nunseen\nunshaken\nunsure\nuntie\nunto\nupon\nuranga\nure\nurea\nuremia\nuren\nurena\nuri\nurian\nuribe\nurie\nurinate\nurine\nurokinase\nurrea\nurrutia\nuruguayan\nusafe\nusage\nuse\nuterine\nutero\nutopia\nutopian\nuyeda\nuyeno\nwaage\nwaara\nwaddie\nwade\nwage\nwageman\nwahine\nwahoo\nwaide\nwain\nwainio\nwainman\nwaite\nwake\nwakeman\nwaken\nwandie\nwane\nwangerin\nwanke\nwanna\nwannabe\nwannabee\nwantage\nwanton\nware\nwarehime\nwarehouse\nwaren\nwarren\nwaseda\nwashoe\nwasson\nwattage\nwattie\nwatton\nwaugaman\nwaukegan\nwaukesha\nwausau\nwaye\nwobbe\nwobegon\nwodehouse\nwoe\nwoebegone\nwoke\nwoken\nwoman\nwomanize\nwomen\nwon\nwonda\nwoo\nwooden\nwoodie\nwoodin\nwoogie\nwootan\nwooten\nwooton\nwootten\nwootton\nwore\nworrisome\nwotton\nyabbadabbadoo\nyaden\nyaffe\nyahoo\nyake\nyamanouchi\nyanke\nyankee\nyannone\nyao\nyaohan\nyaron\nyau\nyaun\nyaupon\nyazoo\nyazzie\nyea\nyeadon\nyeaman\nyearago\nyeaton\nyee\nyemen\nyene\nyeo\nyeoman\nyerena\nyerian\nyo\nyobbo\nyoe\nyoffie\nyoke\nyomiuri\nyon\nyoneyama\nyongue\nyonke\nyoo\nyoon\nyore\nyorio\nyou\nyouman\nyoun\nyounan\nyounge\nyounkin\nyouree\nyouri\nyouse\nyoutube\nyuppie\nzaibatsu\nzain\nzaino\nzaire\nzairean\nzairian\nzakarian\nzaman\nzamboanga\nzane\nzanoyan\nzapien\nzappone\nzarate\nzarre\nzaun\nzazueta\nzea\nzee\nzeeman\nzeese\nzeien\nzeke\nzeman\nzemin\nzena\nzenaida\nzenon\nzeringue\nzero\nziahe\nzieba\nziegenbein\nzieman\nziemann\nziemba\nziemian\nzifferero\nzike\nzine\nzinke\nzisa\nzoe\nzoete\nzombie\nzone\nzoo\nzooropa\nzorine\nzoucha\nzube\nzucchini\nzue\nzuege\nzurita";

// src/runtime/latin-reading.ts
var excludeSet = null;
function romajiExcluded(word) {
  excludeSet ??= new Set(ROMAJI_EXCLUDE.split("\n"));
  return excludeSet.has(word.toLowerCase());
}
var VOWEL = { a: "\u3042", i: "\u3044", u: "\u3046", e: "\u3048", o: "\u304A" };
var SYLLABLE = (() => {
  const t = {};
  const row = (c, kana) => {
    [..."aiueo"].forEach((v, i) => {
      const k = kana[i];
      if (k && k !== "\u30FB") t[c + v] = k;
    });
  };
  row("k", "\u304B\u304D\u304F\u3051\u3053");
  row("g", "\u304C\u304E\u3050\u3052\u3054");
  row("s", "\u3055\u3057\u3059\u305B\u305D");
  row("z", "\u3056\u3058\u305A\u305C\u305E");
  row("t", "\u305F\u3061\u3064\u3066\u3068");
  row("d", "\u3060\u3062\u3065\u3067\u3069");
  row("n", "\u306A\u306B\u306C\u306D\u306E");
  row("h", "\u306F\u3072\u3075\u3078\u307B");
  row("b", "\u3070\u3073\u3076\u3079\u307C");
  row("p", "\u3071\u3074\u3077\u307A\u307D");
  row("m", "\u307E\u307F\u3080\u3081\u3082");
  row("r", "\u3089\u308A\u308B\u308C\u308D");
  row("y", "\u3084\u30FB\u3086\u30FB\u3088");
  row("w", "\u308F\u30FB\u30FB\u30FB\u3092");
  const yoon = (c, i) => {
    t[c + "ya"] = i + "\u3083";
    t[c + "yu"] = i + "\u3085";
    t[c + "yo"] = i + "\u3087";
  };
  yoon("k", "\u304D");
  yoon("g", "\u304E");
  yoon("s", "\u3057");
  yoon("z", "\u3058");
  yoon("t", "\u3061");
  yoon("d", "\u3062");
  yoon("n", "\u306B");
  yoon("h", "\u3072");
  yoon("b", "\u3073");
  yoon("p", "\u3074");
  yoon("m", "\u307F");
  yoon("r", "\u308A");
  yoon("j", "\u3058");
  Object.assign(t, {
    shi: "\u3057",
    sha: "\u3057\u3083",
    shu: "\u3057\u3085",
    she: "\u3057\u3047",
    sho: "\u3057\u3087",
    chi: "\u3061",
    cha: "\u3061\u3083",
    chu: "\u3061\u3085",
    che: "\u3061\u3047",
    cho: "\u3061\u3087",
    tsu: "\u3064",
    fu: "\u3075",
    fa: "\u3075\u3041",
    fi: "\u3075\u3043",
    fe: "\u3075\u3047",
    fo: "\u3075\u3049",
    ji: "\u3058",
    ja: "\u3058\u3083",
    ju: "\u3058\u3085",
    je: "\u3058\u3047",
    jo: "\u3058\u3087",
    ye: "\u3044\u3047"
  });
  return t;
})();
var SPELLINGS = Object.keys(SYLLABLE).sort((a, b) => b.length - a.length);
var CONSONANT = /^[bcdfghjkmnprstwyz]$/;
function romajiToHiragana(word) {
  const w = word.toLowerCase();
  if (w.length < 2 || !/^[a-z']+$/.test(w)) return void 0;
  let out = "";
  let i = 0;
  while (i < w.length) {
    const c = w[i];
    const next = w[i + 1] ?? "";
    if (c === "'") {
      i++;
      continue;
    }
    if (VOWEL[c]) {
      if (c === "o" && next === "h" && !VOWEL[w[i + 2] ?? ""] && w[i + 2] !== "y") {
        out += "\u304A\u304A";
        i += 2;
        continue;
      }
      out += VOWEL[c];
      i++;
      continue;
    }
    if (c === "n" && (next === "" || next === "'" || CONSONANT.test(next) && next !== "y")) {
      out += "\u3093";
      i += next === "n" && !VOWEL[w[i + 2] ?? ""] && w[i + 2] !== "y" ? 2 : 1;
      continue;
    }
    if (c === "m" && (next === "b" || next === "p" || next === "m")) {
      out += "\u3093";
      i++;
      continue;
    }
    if (c === "t" && next === "c" && w[i + 2] === "h") {
      out += "\u3063";
      i++;
      continue;
    }
    if (c === next && CONSONANT.test(c) && c !== "n") {
      out += "\u3063";
      i++;
      continue;
    }
    const s = SPELLINGS.find((x) => w.startsWith(x, i));
    if (!s) return void 0;
    out += SYLLABLE[s];
    i += s.length;
  }
  return out;
}
var LETTER_NAME = {
  a: "\u30A8\u30FC",
  b: "\u30D3\u30FC",
  c: "\u30B7\u30FC",
  d: "\u30C7\u30A3\u30FC",
  e: "\u30A4\u30FC",
  f: "\u30A8\u30D5",
  g: "\u30B8\u30FC",
  h: "\u30A8\u30A4\u30C1",
  i: "\u30A2\u30A4",
  j: "\u30B8\u30A7\u30FC",
  k: "\u30B1\u30FC",
  l: "\u30A8\u30EB",
  m: "\u30A8\u30E0",
  n: "\u30A8\u30CC",
  o: "\u30AA\u30FC",
  p: "\u30D4\u30FC",
  q: "\u30AD\u30E5\u30FC",
  r: "\u30A2\u30FC\u30EB",
  s: "\u30A8\u30B9",
  t: "\u30C6\u30A3\u30FC",
  u: "\u30E6\u30FC",
  v: "\u30D6\u30A4",
  w: "\u30C0\u30D6\u30EA\u30E5\u30FC",
  x: "\u30A8\u30C3\u30AF\u30B9",
  y: "\u30EF\u30A4",
  z: "\u30BC\u30C3\u30C8"
};
function spellLetters(run) {
  return [...run.toLowerCase()].map((c) => LETTER_NAME[c] ?? "").join("");
}
function readLatinRun(run) {
  if (!/[a-z]/.test(run) && run.replace(/[-']/g, "").length <= 3) return { text: spellLetters(run), kind: "acronym" };
  const plain = !/[A-Z]/.test(run.slice(1)) || !/[a-z]/.test(run);
  if (plain && !run.includes("-") && !romajiExcluded(run)) {
    const r = romajiToHiragana(run);
    if (r) return { text: r, kind: "romaji" };
  }
  return { text: run.toLowerCase(), kind: "english" };
}
var RUN = /[A-Za-z]+(?:[-'][A-Za-z]+)*/g;
var LETTER = /[A-Za-z]/;
var ADDRESS = /[.@/:_\\#=&%+~]/;
var NAME_CHAR = /[A-Za-z0-9]/;
function readLatin(text) {
  if (!LETTER.test(text)) return text;
  return text.replace(RUN, (run, at) => {
    const b1 = text[at - 1] ?? "", b2 = text[at - 2] ?? "";
    const a1 = text[at + run.length] ?? "", a2 = text[at + run.length + 1] ?? "";
    if (ADDRESS.test(b1) && NAME_CHAR.test(b2) || ADDRESS.test(a1) && NAME_CHAR.test(a2)) return run;
    if (b1 === "/" || a1 === "/" || b1 === "@" || a1 === "@" || a1 === ":" && a2 === "/") return run;
    return readLatinRun(run).text;
  });
}
function foldLongVowels(text) {
  return text.replace(/[āâáàīîíìūûúùēêéèōôóòĀÂÁÀĪÎÍÌŪÛÚÙĒÊÉÈŌÔÓÒ]/g, (ch, at) => {
    const [base = "", mark = ""] = ch.normalize("NFD");
    const lower = base.toLowerCase();
    if (!"\u0304\u0302".includes(mark) || mark === "") return base;
    const long = lower === "o" ? "u" : lower;
    const word = /[\p{L}]+/u.exec(text.slice(Math.max(0, text.slice(0, at).search(/\p{L}*$/u))))?.[0] ?? ch;
    return base + (base !== lower && word === word.toUpperCase() && word.length > 1 ? long.toUpperCase() : long);
  });
}

// src/runtime/ja-text-normalize.ts
var DIGIT_NAMES = ["\u96F6", "\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D", "\u4E03", "\u516B", "\u4E5D"];
var GROUP_UNITS = ["", "\u4E07", "\u5104", "\u5146", "\u4EAC", "\u5793", "\u79ED", "\u7A63", "\u6E9D", "\u6F97", "\u6B63", "\u8F09", "\u6975"];
var PLACE_UNITS = ["\u5343", "\u767E", "\u5341", ""];
var CURRENCY_UNIT = { "$": "\u30C9\u30EB", "\xA3": "\u30DD\u30F3\u30C9", "\xA5": "\u5186", "\u20AC": "\u30E6\u30FC\u30ED" };
var TO_APOSTROPHE = /* @__PURE__ */ new Set([...`'"()[]`, "\u2018", "\u2019", "\u201C", "\u201D", "\u300C", "\u300D", "\u300A", "\u300B", "\u3010", "\u3011"]);
var TO_COMMA = /* @__PURE__ */ new Set(["\u3001", "\u30FB", "\xB7"]);
var TO_HYPHEN = /* @__PURE__ */ new Set([
  "\u2010",
  "\u2012",
  "\u2013",
  "\u2014",
  "\u2015",
  "\u2043",
  "\u2212",
  "\u2500",
  "\u2501",
  "\u02D7",
  "\u23AF",
  "\u23E4",
  "\u2E3A",
  "\u2E3B"
]);
var TO_LONG_MARK = /* @__PURE__ */ new Set(["~", "\u301C"]);
function isAllowed(cp) {
  if (cp >= 65 && cp <= 90 || cp >= 97 && cp <= 122) return true;
  if (cp === 33 || cp === 63 || cp === 39 || cp === 44 || cp === 45 || cp === 46) return true;
  if (cp >= 880 && cp <= 1023 || cp >= 7936 && cp <= 8191) return true;
  if (cp >= 12352 && cp <= 12440 || cp === 12445 || cp === 12446) return true;
  if (cp === 12293) return true;
  if (cp >= 12448 && cp <= 12538 || cp >= 12540 && cp <= 12542) return true;
  return cp >= 13312 && cp <= 19903 || cp >= 19968 && cp <= 40959;
}
function readGroup(group) {
  const padded = group.padStart(4, "0");
  let out = "";
  for (let p = 0; p < 4; p++) {
    const d = padded.charCodeAt(p) - 48;
    if (d === 0) continue;
    const unit = PLACE_UNITS[p] ?? "";
    out += (d === 1 && unit !== "" ? "" : DIGIT_NAMES[d]) + unit;
  }
  return out;
}
function readInteger(digits) {
  const s = digits.replace(/^0+/, "");
  if (s === "") return DIGIT_NAMES[0];
  const groupCount = Math.ceil(s.length / 4);
  if (groupCount > GROUP_UNITS.length) return null;
  const head = s.length - (groupCount - 1) * 4;
  let out = "";
  for (let g = 0; g < groupCount; g++) {
    const part = g === 0 ? s.slice(0, head) : s.slice(head + (g - 1) * 4, head + g * 4);
    if (/^0+$/.test(part)) continue;
    const unit = GROUP_UNITS[groupCount - 1 - g] ?? "";
    out += (part.replace(/^0+/, "") === "1" && unit !== "" ? "\u4E00" : readGroup(part)) + unit;
  }
  return out;
}
var NUMERAL = /^([0-9]+)(?:\.([0-9]+))?$/;
function numberToKanji(s) {
  const m = NUMERAL.exec(s);
  if (!m) throw new Error(`not a numeral: ${s}`);
  const whole = readInteger(m[1] ?? "");
  const frac = (m[2] ?? "").replace(/0+$/, "");
  if (whole === null) return m[2] === void 0 ? "" : ".";
  if (frac === "") return whole;
  let out = whole + "\u70B9";
  for (const ch of frac) out += DIGIT_NAMES[ch.charCodeAt(0) - 48];
  return out;
}
var DIGIT_KANA = ["\u30BC\u30ED", "\u30A4\u30C1", "\u30CB\u30FC", "\u30B5\u30F3", "\u30E8\u30F3", "\u30B4\u30FC", "\u30ED\u30AF", "\u30CA\u30CA", "\u30CF\u30C1", "\u30AD\u30E5\u30FC"];
var NUM_HYPHEN = "[-\u2010\u2011\u2012\u2013\u2014\u2212\u30FC]";
var HYPHEN_GROUPS = new RegExp(`(?<![0-9A-Za-z.\\-])[0-9]+(?:${NUM_HYPHEN}[0-9]+)+(?![0-9A-Za-z]|\\.[0-9])`, "g");
var KANJI = /[\u3400-\u4dbf\u4e00-\u9fff]/;
var POSTAL_MARK = new RegExp(`\u3012\\s*([0-9]{3})(?:${NUM_HYPHEN})?([0-9]{4})(?![0-9])`, "g");
var digitsToKana = (groups) => groups.map((g) => [...g].map((d) => DIGIT_KANA[d.charCodeAt(0) - 48]).join("")).join("\u3001");
function isHyphenDate(groups) {
  const [y, m, d] = groups;
  if (groups.length < 2 || groups.length > 3 || y?.length !== 4 || !m || m.length > 2) return false;
  const mm = Number(m);
  if (mm < 1 || mm > 12) return false;
  if (d === void 0) return true;
  const dd = Number(d);
  return d.length <= 2 && dd >= 1 && dd <= 31;
}
function readsDigitByDigit(groups) {
  if (isHyphenDate(groups)) return false;
  const total = groups.reduce((n, g) => n + g.length, 0);
  if (groups[0].startsWith("0") && total >= 6) return true;
  if (groups.length === 2 && groups[0].length === 3 && groups[1].length === 4) return true;
  return total >= 10;
}
function readDigitNumbers(s) {
  s = s.replace(POSTAL_MARK, (_m, a, b) => digitsToKana([a, b]));
  return s.replace(HYPHEN_GROUPS, (run, at, all) => {
    const groups = run.split(new RegExp(NUM_HYPHEN));
    if (!run.startsWith("0") && KANJI.test(all[at + run.length] ?? "")) return run;
    return readsDigitByDigit(groups) ? digitsToKana(groups) : run;
  });
}
var AMOUNT_UNIT = "\u5146\u5104\u4E07\u5343\u767E";
var CURRENCY_WORD = "(?:\u5186|\u30C9\u30EB|\u30E6\u30FC\u30ED|\u30A6\u30A9\u30F3|\u5143|\u30DD\u30F3\u30C9|\u30BB\u30F3\u30C8|\u30EB\u30D4\u30FC|\u30D0\u30FC\u30C4|\u30DA\u30BD|\u30D5\u30E9\u30F3)";
var AMOUNT = new RegExp(`(?<![0-9A-Za-z.]|[0-9A-Za-z]-)(-?)([0-9]+(?:[${AMOUNT_UNIT}][0-9]+)*[${AMOUNT_UNIT}]?)(?![0-9]|\\.[0-9])(?=(${CURRENCY_WORD})?)`, "g");
function readAmounts(s) {
  return s.replace(AMOUNT, (whole, minus, chain, currency, at, all) => {
    if (currency === void 0 && !/[兆億万]/.test(chain)) return whole;
    if (minus && /[0-9A-Za-z]/.test(all[at - 1] ?? "")) return whole;
    if (/^0+$/.test(chain)) return whole;
    if (!LONG_RUN.test(chain)) return whole;
    const kanji = chain.replace(/[0-9]+/g, (d) => numberToKanji(d));
    return (minus ? "\u30DE\u30A4\u30CA\u30B9" : "") + kanji;
  });
}
var LONG_RUN = /[0-9]{5}/;
var KANA_DIGIT = ["", "\u30A4\u30C1", "\u30CB", "\u30B5\u30F3", "\u30E8\u30F3", "\u30B4", "\u30ED\u30AF", "\u30CA\u30CA", "\u30CF\u30C1", "\u30AD\u30E5\u30A6"];
var KANA_GROUP_UNIT = ["", "\u30DE\u30F3", "\u30AA\u30AF", "\u30C1\u30E7\u30A6"];
var CURRENCY_KANA = { "\u5186": "\u30A8\u30F3", "\u30C9\u30EB": "\u30C9\u30EB", "\u30E6\u30FC\u30ED": "\u30E6\u30FC\u30ED", "\u30A6\u30A9\u30F3": "\u30A6\u30A9\u30F3", "\u5143": "\u30B2\u30F3", "\u30DD\u30F3\u30C9": "\u30DD\u30F3\u30C9" };
var KANJI_UNIT_VALUE = { "\u5146": 10n ** 12n, "\u5104": 10n ** 8n, "\u4E07": 10n ** 4n, "\u5343": 1000n, "\u767E": 100n };
var CURRENCY_AMOUNT = /(?<![0-9A-Za-z.]|[0-9A-Za-z]-)(-?)([0-9]+(?:[兆億万千百][0-9]*)*)(円|ドル|ユーロ|ウォン|元(?![\u3400-\u9fff])|ポンド)(?![0-9])/g;
var AMOUNT_RANGE_HEAD = /(?<![0-9A-Za-z.]|[0-9A-Za-z]-)([0-9]+(?:[兆億万千百][0-9]*)*)(?=\s*(?:[〜~～]|から)\s*[0-9]+(?:[兆億万千百][0-9]*)*(?:円|ドル|ユーロ|ウォン|元|ポンド))/g;
function kanaGroup(n, unit) {
  const th = Math.floor(n / 1e3), hu = Math.floor(n / 100) % 10, te = Math.floor(n / 10) % 10, on = n % 10;
  let out = "";
  if (th) out += th === 1 ? unit !== "" && hu + te + on === 0 ? "\u30A4\u30C3\u30BB\u30F3" : "\u30BB\u30F3" : th === 3 ? "\u30B5\u30F3\u30BC\u30F3" : th === 8 ? "\u30CF\u30C3\u30BB\u30F3" : KANA_DIGIT[th] + "\u30BB\u30F3";
  if (hu) out += hu === 1 ? "\u30D2\u30E3\u30AF" : hu === 3 ? "\u30B5\u30F3\u30D3\u30E3\u30AF" : hu === 6 ? "\u30ED\u30C3\u30D4\u30E3\u30AF" : hu === 8 ? "\u30CF\u30C3\u30D4\u30E3\u30AF" : KANA_DIGIT[hu] + "\u30D2\u30E3\u30AF";
  const chou = unit === "\u30C1\u30E7\u30A6";
  if (te) out += (te === 1 ? "" : KANA_DIGIT[te]) + (chou && !on ? "\u30B8\u30E5\u30C3" : "\u30B8\u30E5\u30A6");
  if (on) out += chou && (on === 1 || on === 8) ? on === 1 ? "\u30A4\u30C3" : "\u30CF\u30C3" : KANA_DIGIT[on];
  return out + unit;
}
function amountKana(v) {
  if (v <= 0n || v >= 10n ** 16n) return null;
  const s = v.toString();
  const groups = [];
  for (let e = s.length; e > 0; e -= 4) groups.unshift(Number(s.slice(Math.max(0, e - 4), e)));
  let out = "";
  groups.forEach((g, i) => {
    if (g) out += kanaGroup(g, KANA_GROUP_UNIT[groups.length - 1 - i] ?? "");
  });
  return out;
}
function chainValue(chain) {
  let total = 0n, section = 0n, lastBig = 10n ** 16n, lastSmall = 10000n;
  for (const m of chain.matchAll(/([0-9]*)([兆億万千百]?)/g)) {
    if (m[0] === "") continue;
    const digits = m[1] ? BigInt(m[1]) : null;
    const u = m[2] ? KANJI_UNIT_VALUE[m[2]] : 1n;
    if (u >= 10000n) {
      if (u >= lastBig) return null;
      const part = section + (digits ?? 0n);
      total += (part === 0n ? 1n : part) * u;
      section = 0n;
      lastBig = u;
      lastSmall = 10000n;
    } else if (u > 1n) {
      if (u >= lastSmall) return null;
      section += (digits ?? 1n) * u;
      lastSmall = u;
    } else {
      section += digits ?? 0n;
      lastSmall = 1n;
    }
  }
  return total + section;
}
function readCurrencyAmounts(s) {
  s = s.replace(AMOUNT_RANGE_HEAD, (whole, chain, at, all) => {
    const tail = /^\s*(?:から)\s*([0-9]+(?:[兆億万千百][0-9]*)*)/.exec(all.slice(at + chain.length));
    if (!LONG_RUN.test(chain) && !(tail && LONG_RUN.test(tail[1] ?? ""))) return whole;
    const v = chainValue(chain);
    return v === null ? whole : (v === 0n ? "\u30BC\u30ED" : amountKana(v)) ?? whole;
  });
  return s.replace(CURRENCY_AMOUNT, (whole, minus, chain, cur, at, all) => {
    if (minus && /[0-9A-Za-z]/.test(all[at - 1] ?? "")) return whole;
    if (!LONG_RUN.test(chain)) return whole;
    const v = chainValue(chain);
    if (v === null) return whole;
    let k = v === 0n ? "\u30BC\u30ED" : amountKana(v);
    if (k === null) return whole;
    if (cur === "\u5186" && v % 10n === 4n) k = k.replace(/ヨン$/, "\u30E8");
    return (minus ? "\u30DE\u30A4\u30CA\u30B9" : "") + k + (CURRENCY_KANA[cur] ?? cur);
  });
}
var UNIT_RULES = {
  "\u30E1\u30FC\u30C8\u30EB": { cls: "none", base: "\u30E1\u30FC\u30C8\u30EB" },
  "\u30AD\u30ED\u30E1\u30FC\u30C8\u30EB": { cls: "k", base: "\u30AD\u30ED\u30E1\u30FC\u30C8\u30EB" },
  "\u30AD\u30ED": { cls: "k", base: "\u30AD\u30ED" },
  "\u30AD\u30ED\u30B0\u30E9\u30E0": { cls: "k", base: "\u30AD\u30ED\u30B0\u30E9\u30E0" },
  "\u30BB\u30F3\u30C1": { cls: "k", base: "\u30BB\u30F3\u30C1" },
  "\u30BB\u30F3\u30C1\u30E1\u30FC\u30C8\u30EB": { cls: "k", base: "\u30BB\u30F3\u30C1\u30E1\u30FC\u30C8\u30EB" },
  "\u30DF\u30EA": { cls: "none", base: "\u30DF\u30EA" },
  "\u30DF\u30EA\u30E1\u30FC\u30C8\u30EB": { cls: "none", base: "\u30DF\u30EA\u30E1\u30FC\u30C8\u30EB" },
  "\u30B0\u30E9\u30E0": { cls: "none", base: "\u30B0\u30E9\u30E0" },
  "\u30EA\u30C3\u30C8\u30EB": { cls: "none", base: "\u30EA\u30C3\u30C8\u30EB" },
  "\u30D1\u30FC\u30BB\u30F3\u30C8": { cls: "k", base: "\u30D1\u30FC\u30BB\u30F3\u30C8", keep: "1,6,8,100" },
  "\u5EA6": { cls: "none", base: "\u30C9" },
  "\u79D2": { cls: "none", base: "\u30D3\u30E7\u30A6" },
  "\u30DA\u30FC\u30B8": { cls: "k", base: "\u30DA\u30FC\u30B8" },
  "\u500B": { cls: "k", base: "\u30B3" },
  "\u56DE": { cls: "k", base: "\u30AB\u30A4" },
  "\u6B73": { cls: "k", base: "\u30B5\u30A4", keep: "6,100" },
  "\u624D": { cls: "k", base: "\u30B5\u30A4", keep: "6,100" },
  "\u679A": { cls: "none", base: "\u30DE\u30A4" },
  "\u672C": { cls: "h", base: "\u30DB\u30F3", p: "\u30DD\u30F3", b: "\u30DC\u30F3" },
  "\u676F": { cls: "h", base: "\u30CF\u30A4", p: "\u30D1\u30A4", b: "\u30D0\u30A4" },
  "\u5339": { cls: "h", base: "\u30D2\u30AD", p: "\u30D4\u30AD", b: "\u30D3\u30AD" },
  "\u53F0": { cls: "none", base: "\u30C0\u30A4" },
  "\u4EF6": { cls: "k", base: "\u30B1\u30F3" },
  "\u70B9": { cls: "k", base: "\u30C6\u30F3", keep: "6,100" },
  "\u4F4D": { cls: "none", base: "\u30A4" },
  "\u756A": { cls: "none", base: "\u30D0\u30F3" }
};
var UNIT_ALT = Object.keys(UNIT_RULES).sort((a, b) => b.length - a.length).join("|");
var LONG_BEFORE_UNIT = new RegExp(`(?<![0-9A-Za-z.]|[0-9A-Za-z]-)([0-9]{5,16})(${UNIT_ALT})(?![0-9])`, "g");
function unitKana(v, unit) {
  const r = UNIT_RULES[unit];
  const k = amountKana(v);
  if (!r || k === null) return null;
  if (r.cls === "none") return k + r.base;
  const keep = new Set((r.keep ?? "").split(","));
  const p = r.p ?? r.base, b = r.b ?? r.base;
  const lastTwo = Number(v % 100n), lastThree = Number(v % 1000n);
  if (/イチ$/.test(k) && !keep.has("1")) return k.slice(0, -2) + "\u30A4\u30C3" + p;
  if (/ロク$/.test(k) && !keep.has("6")) return k.slice(0, -2) + "\u30ED\u30C3" + p;
  if (/ハチ$/.test(k) && !keep.has("8")) return k.slice(0, -2) + "\u30CF\u30C3" + p;
  if (/ジュウ$/.test(k) && lastTwo % 10 === 0) return k.slice(0, -3) + "\u30B8\u30E5\u30C3" + p;
  if (/ャク$/.test(k) && lastThree % 100 === 0 && !keep.has("100")) return k.slice(0, -1) + "\u30C3" + p;
  if (r.cls === "h" && (/サン$/.test(k) || /[セゼ]ン$|マン$/.test(k))) return k + b;
  return k + r.base;
}
function readLongUnitNumbers(s) {
  return s.replace(LONG_BEFORE_UNIT, (whole, digits, unit) => unitKana(BigInt(digits), unit) ?? whole);
}
function numbersToAmounts(n) {
  if (n === void 0 || n === "rule") return "kana";
  if (n === "model") return false;
  throw new RangeError(`zen-tts: numbers must be 'rule' or 'model' (got ${String(n)})`);
}
function normalizeOwnText(text, o = {}) {
  let s = o.latin === false ? text.normalize("NFKC") : readLatin(foldLongVowels(text.normalize("NFKC")));
  s = readDigitNumbers(s);
  s = s.replace(/(?<=[0-9]),(?=[0-9]{3})/g, "");
  s = s.replace(/([$£¥€])([0-9][0-9.]*)/g, (_m, sign, run) => run + (CURRENCY_UNIT[sign] ?? ""));
  s = s.replace(/(?<=[0-9])\s*[〜~～]\s*(?=[0-9])/g, "\u304B\u3089");
  s = s.replace(/%/g, "\u30D1\u30FC\u30BB\u30F3\u30C8");
  if (o.amounts === "kanji") s = readAmounts(s);
  else if (o.amounts === "kana") s = readLongUnitNumbers(readCurrencyAmounts(s));
  s = s.replace(/(?<=[0-9])\.(?=[0-9])/g, "\u70B9");
  s = s.replace(/・・・/g, "...");
  let out = "";
  for (const ch of s) {
    if (TO_APOSTROPHE.has(ch)) out += "'";
    else if (ch === "\u3002" || ch === "$" || ch === "\n") out += ".";
    else if (TO_COMMA.has(ch)) out += ",";
    else if (TO_HYPHEN.has(ch)) out += "-";
    else if (TO_LONG_MARK.has(ch)) out += "\u30FC";
    else if (isAllowed(ch.codePointAt(0) ?? 0) || ch >= "0" && ch <= "9") out += ch;
  }
  return out;
}

// src/runtime/speak-rate.ts
var SPEED_MIN = 0.5;
var SPEED_MAX = 1.5;
var PITCH_MIN = -6;
var PITCH_MAX = 12;
function checkSpeedPitch(speed, pitch) {
  if (speed !== void 0 && !(Number.isFinite(speed) && speed >= SPEED_MIN && speed <= SPEED_MAX)) {
    throw new RangeError(`speed must be ${SPEED_MIN}..${SPEED_MAX} (got ${speed})`);
  }
  if (pitch !== void 0 && !(Number.isFinite(pitch) && pitch >= PITCH_MIN && pitch <= PITCH_MAX)) {
    throw new RangeError(`pitch must be ${PITCH_MIN}..${PITCH_MAX} semitones (got ${pitch})`);
  }
}
function scaleDurations(dur, speed) {
  if (speed === 1) return [...dur];
  const out = [];
  let exact = 0;
  let emitted = 0;
  for (const d of dur) {
    exact += d / speed;
    const n = Math.max(1, Math.round(exact - emitted));
    out.push(n);
    emitted += n;
  }
  return out;
}
function shiftF0(f0, pitch) {
  return pitch === 0 ? [...f0] : f0.map((v) => v + pitch);
}
function applySpeedPitch(f0, dur, speed, pitch) {
  checkSpeedPitch(speed, pitch);
  return {
    f0: pitch === void 0 || pitch === 0 ? f0 : shiftF0(f0, pitch),
    dur: speed === void 0 || speed === 1 ? dur : scaleDurations(dur, speed)
  };
}

// src/runtime/kana-phones.ts
var LONG_VOWEL_MARK = "\u30FC";
function hiraganaToKatakana(s) {
  let out = "";
  for (const ch of s) {
    const cp = ch.codePointAt(0) ?? 0;
    out += cp >= 12353 && cp <= 12438 || cp === 12445 || cp === 12446 ? String.fromCodePoint(cp + 96) : ch;
  }
  return out;
}
function kanaToPhones(reading, kana) {
  const units = [...hiraganaToKatakana(reading)];
  const phones = [];
  for (let pos = 0; pos < units.length; ) {
    const one = units[pos] ?? "";
    if (one === LONG_VOWEL_MARK) {
      const last = phones[phones.length - 1];
      if (last !== void 0) phones.push(last);
      pos += 1;
      continue;
    }
    const pair = one + (units[pos + 1] ?? "");
    const key = pos + 1 < units.length && pair in kana ? pair : one in kana ? one : null;
    if (key === null) throw new Error(`\u8AAD\u307F\u306B\u4F7F\u3048\u306A\u3044\u6587\u5B57\u3067\u3059\uFF1A${one}`);
    const [consonant, vowel] = kana[key] ?? ["", ""];
    if (consonant !== "") phones.push(consonant);
    phones.push(vowel);
    pos += key.length;
  }
  return phones;
}

// src/runtime/tts-own-prosody.ts
var MARK = { none: 0, rise: 1, fall: 2, phrase: 3, pause: 4 };
var MORA_END = /* @__PURE__ */ new Set(["a", "i", "u", "e", "o", "N", "a:", "i:", "u:", "e:", "o:", "q"]);
var DEFAULT_OWN_DICT_SETTINGS = { accentHeight: 4.5 };
var DEFAULT_PITCH_RANGE = [7.52, 8.38, 5.77, 7.48, 6.36];
function voiceDictSettings(settings, meta) {
  const s = settings ?? DEFAULT_OWN_DICT_SETTINGS;
  return s.pitchRange || !meta.pitchRange ? s : { ...s, pitchRange: meta.pitchRange };
}
function pitchRangeOf(blend, range = DEFAULT_PITCH_RANGE) {
  const sum = emotionNames.reduce((s, k) => s + Math.max(0, blend[k]), 0);
  if (sum <= 0) return range[0];
  return emotionNames.reduce((s, k, i) => s + Math.max(0, blend[k]) * range[i], 0) / sum;
}
function contourF0(f0, phones, a, b, values, range) {
  const out = [...f0];
  const groups = [];
  let from = a;
  for (let i = a; i < b; i++) if (MORA_END.has(phones[i])) {
    groups.push([from, i + 1]);
    from = i + 1;
  }
  if (!groups.length || !values.length) return out;
  const mean = ([s, e]) => {
    let m = 0;
    for (let i = s; i < e; i++) m += f0[i];
    return m / (e - s);
  };
  const means = groups.map(mean);
  const level = means.reduce((x, y) => x + y, 0) / means.length;
  groups.slice(0, values.length).forEach(([s, e], k) => {
    const shift = level + values[k] * range - means[k];
    for (let i = s; i < e; i++) out[i] = f0[i] + shift;
  });
  return out;
}
function roundHalfEven(v) {
  const r = Math.round(v);
  return Math.abs(v - Math.trunc(v)) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}
function slotsToPhones(slots, meta, nSlots) {
  const phones = [];
  const marks = [];
  const spans = [];
  for (const s of slots) {
    const a = phones.length;
    for (let k = 0; k < nSlots; k++) {
      if (s[k]) {
        phones.push(meta.phoneClasses[s[k]]);
        marks.push(s[nSlots + k]);
      }
    }
    spans.push([a, phones.length]);
  }
  return { phones, marks, spans };
}
function withEndMark(text, punct) {
  const last = text[text.length - 1];
  if (last === void 0 || punct.has(last)) return { text, added: false };
  return { text: text + ".", added: true };
}
function dropEndMark(g) {
  const spans = g.spans.slice(0, -1);
  const end = spans.length ? spans[spans.length - 1][1] : 0;
  return { phones: g.phones.slice(0, end), marks: g.marks.slice(0, end), spans };
}
function tonesFromMarks(phones, marks, punct) {
  const tones = new Array(phones.length).fill(0);
  let phrase = [];
  let cur = 0;
  const close = () => {
    const vals = new Set(phrase.map(([, t]) => t));
    const only = (...ok) => [...vals].every((v) => ok.includes(v));
    if (vals.size === 2 && vals.has(-1) && vals.has(0)) for (const [i, t] of phrase) tones[i] = t + 1;
    else if (only(0, 1)) for (const [i, t] of phrase) tones[i] = t;
    else {
      const top = Math.max(...vals);
      for (const [i, t] of phrase) tones[i] = t === top ? 1 : 0;
    }
    phrase = [];
  };
  phones.forEach((p, i) => {
    if (punct.has(p)) return;
    phrase.push([i, cur]);
    const m = marks[i];
    if (m === MARK.rise) cur++;
    else if (m === MARK.fall) cur--;
    else if (m === MARK.phrase || m === MARK.pause) {
      close();
      cur = 0;
    }
  });
  close();
  return tones;
}
function accentFeatures(phones, marks, punct) {
  const n = phones.length;
  const tone = tonesFromMarks(phones, marks, punct);
  const nucleus = marks.map((m) => m === MARK.fall ? 1 : 0);
  const boundary = new Array(n).fill(0);
  const pos = new Array(n).fill(0);
  const groups = [];
  let cur = [];
  let start = true;
  phones.forEach((p, i) => {
    if (punct.has(p)) return;
    if (start) {
      boundary[i] = 1;
      start = false;
    }
    cur.push(i);
    if (marks[i] === MARK.phrase || marks[i] === MARK.pause) {
      groups.push(cur);
      cur = [];
      start = true;
    }
  });
  if (cur.length) groups.push(cur);
  for (const g of groups) g.forEach((i, k) => {
    pos[i] = k / Math.max(1, g.length - 1);
  });
  return { tone, nucleus, boundary, pos };
}
function templateParams(meta, blend) {
  const dot = (v) => emotionNames.reduce((s, k, i) => s + blend[k] * v[i], 0);
  return { B: dot(meta.template.B), H: dot(meta.template.H), D: dot(meta.template.D) };
}
function predictorInput(phones, marks, punct) {
  const ph = ["_", ...phones, "_"];
  const mk = [0, ...marks, 0];
  return { phones: ph, marks: mk, acc: accentFeatures(ph, mk, punct) };
}
function prosodyFromHead(input, head, meta, blend, strength = 1) {
  const { B, H, D } = templateParams(meta, blend);
  const P = input.phones.length;
  const dur = [];
  const template = [];
  const dev = [];
  const f0 = [];
  const energy = [];
  const voiced = [];
  for (let i = 0; i < P; i++) {
    dur.push(Math.max(1, roundHalfEven(Math.exp(head[i * 4]) - 1)));
    const t = B + H * input.acc.tone[i] - D * input.acc.pos[i];
    template.push(t);
    dev.push(head[i * 4 + 1]);
    f0.push(t + strength * head[i * 4 + 1]);
    energy.push(head[i * 4 + 2]);
    voiced.push(1 / (1 + Math.exp(-head[i * 4 + 3])));
  }
  return { ...input, dur, template, dev, f0, energy, voiced };
}
function frameRows(pr) {
  const F = pr.dur.reduce((s, d) => s + d, 0);
  const idx = new Uint32Array(F);
  const extra = new Float32Array(F * 4);
  const start = [];
  const centre = [];
  let f = 0;
  pr.dur.forEach((d, p) => {
    start.push(f);
    centre.push(f + d / 2);
    for (let k = 0; k < d; k++) idx[f++] = p;
  });
  let j = 0;
  for (let t = 0; t < F; t++) {
    const x = t + 0.5;
    while (j < centre.length - 1 && centre[j + 1] <= x) j++;
    let v;
    if (x <= centre[0]) v = pr.f0[0];
    else if (x >= centre[centre.length - 1]) v = pr.f0[centre.length - 1];
    else v = pr.f0[j] + (pr.f0[j + 1] - pr.f0[j]) * (x - centre[j]) / (centre[j + 1] - centre[j]);
    const p = idx[t];
    extra[t * 4] = v / 12;
    extra[t * 4 + 1] = pr.energy[p];
    extra[t * 4 + 2] = (x - start[p]) / pr.dur[p];
    extra[t * 4 + 3] = pr.voiced[p];
  }
  return { idx, extra };
}
function moraEnds(phones) {
  const out = [];
  phones.forEach((p, i) => {
    if (MORA_END.has(p)) out.push(i);
  });
  return out;
}
function setAccent(phones, marks, a, b, typ) {
  const mk = [...marks];
  for (let i = a; i < b; i++) if (mk[i] === MARK.rise || mk[i] === MARK.fall) mk[i] = 0;
  const ends = moraEnds(phones.slice(a, b)).map((i) => i + a);
  if (!ends.length) return mk;
  if (typ === 1) {
    if (mk[ends[0]] === 0) mk[ends[0]] = MARK.fall;
    return mk;
  }
  if (mk[ends[0]] === 0) mk[ends[0]] = MARK.rise;
  const n = ends[Math.min(typ, ends.length) - 1];
  if (typ > 1 && n !== void 0 && mk[n] === 0) mk[n] = MARK.fall;
  return mk;
}
function phraseEnd(marks, b) {
  let i = b - 1;
  while (i < marks.length - 1 && marks[i] !== MARK.phrase && marks[i] !== MARK.pause) i++;
  return i + 1;
}
function dictPhraseF0(base, edited, a, e, meta, blend, height, strength = 0, dev) {
  const { B, D } = templateParams(meta, blend);
  const tone = edited.acc.tone;
  const pos = edited.acc.pos;
  const at = (i) => B + height * tone[i] - D * pos[i];
  const i0 = a + 1;
  const i1 = e + 1;
  const lv0 = base.f0[i0 - 1] - at(i0 - 1);
  const lv1 = i1 < tone.length ? base.f0[i1] - at(i1) : lv0;
  const f0 = [...base.f0];
  const n = i1 - i0;
  for (let k = 0; k < n; k++) {
    const t = (k + 1) / (n + 1);
    const i = i0 + k;
    f0[i] = at(i) + (1 - t) * lv0 + t * lv1 + (dev ? strength * dev[i] : 0);
  }
  return f0;
}
function applyOwnDict(norm, entries, latin = true) {
  if (!entries.length) return { text: norm, matches: [] };
  const sorted = entries.map((e) => ({ e, s: normalizeOwnText(e.surface, { latin }).replace(/[.]$/, "") })).filter((x) => x.s !== "").sort((x, y) => y.s.length - x.s.length);
  let text = "";
  const matches = [];
  let i = 0;
  outer: while (i < norm.length) {
    for (const { e, s } of sorted) {
      if (norm.startsWith(s, i)) {
        const r = hiraganaToKatakana(e.reading);
        matches.push({ entry: e, start: text.length, end: text.length + r.length });
        text += r;
        i += s.length;
        continue outer;
      }
    }
    text += norm[i];
    i++;
  }
  return { text, matches };
}
function dictLabels(g2p, matches, kana) {
  const phones = [];
  const marks = [];
  const words = [];
  let aligned = true;
  let next = 0;
  for (const m of matches) {
    const a0 = g2p.spans[m.start][0];
    const b0 = g2p.spans[m.end - 1][1];
    for (let i = next; i < a0; i++) {
      phones.push(g2p.phones[i]);
      marks.push(g2p.marks[i]);
    }
    next = b0;
    const a = phones.length;
    if (m.entry.accent === void 0) {
      for (let i = a0; i < b0; i++) {
        phones.push(g2p.phones[i]);
        marks.push(g2p.marks[i]);
      }
      words.push({ entry: m.entry, a, b: phones.length });
      continue;
    }
    const ph = kanaToPhones(m.entry.reading, kana);
    if (ph.length !== b0 - a0 || ph.some((p, k) => p !== g2p.phones[a0 + k])) aligned = false;
    const last = g2p.marks[b0 - 1];
    for (const p of ph) {
      phones.push(p);
      marks.push(0);
    }
    if (last === MARK.phrase || last === MARK.pause) marks[marks.length - 1] = last;
    if ((m.entry.phrase ?? "split") === "split" && a > 0 && marks[a - 1] === 0) marks[a - 1] = MARK.phrase;
    words.push({ entry: m.entry, a, b: phones.length });
  }
  for (let i = next; i < g2p.phones.length; i++) {
    phones.push(g2p.phones[i]);
    marks.push(g2p.marks[i]);
  }
  let mk = marks;
  for (const w of words) {
    if (w.entry.accent === void 0) continue;
    mk = setAccent(phones, mk, w.a, w.b, w.entry.accent);
    const e = phraseEnd(mk, w.b);
    for (let i = w.b; i < e; i++) if (mk[i] === MARK.rise || mk[i] === MARK.fall) mk[i] = 0;
  }
  return { phones, marks: mk, words, aligned };
}
function dictProsody(base, dict, words, meta, blend, settings) {
  let f0 = [...base.f0];
  const dur = [...base.dur];
  for (const w of words) {
    const e = w.entry;
    if (e.accent !== void 0) {
      const end = phraseEnd(dict.marks.slice(1, -1), w.b);
      f0 = dictPhraseF0({ f0 }, dict, w.a, end, meta, blend, settings.accentHeight, e.strength ?? 0, dict.dev);
    }
    if (e.contour?.length) f0 = contourF0(f0, dict.phones, w.a + 1, w.b + 1, e.contour, pitchRangeOf(blend, settings.pitchRange));
    const ends = moraEnds(dict.phones.slice(w.a + 1, w.b + 1)).map((i) => i + w.a + 1);
    let from = w.a + 1;
    ends.forEach((end, k) => {
      for (let i = from; i <= end; i++) {
        if (e.pitch?.[k]) f0[i] = f0[i] + e.pitch[k];
        if (e.length?.[k] !== void 0 && e.length[k] !== 1) dur[i] = Math.max(1, roundHalfEven(dur[i] * e.length[k]));
      }
      from = end + 1;
    });
  }
  return { f0, dur };
}

// src/runtime/half.ts
var HALF = (() => {
  const t = new Float32Array(65536);
  for (let h = 0; h < 65536; h++) {
    const s = h & 32768 ? -1 : 1;
    const e = h >> 10 & 31;
    const m = h & 1023;
    t[h] = e === 0 ? s * m * 2 ** -24 : e === 31 ? m ? NaN : s * Infinity : s * (1 + m / 1024) * 2 ** (e - 15);
  }
  return t;
})();
function toHalf(v) {
  const f = new Float32Array([v]);
  const x = new Uint32Array(f.buffer)[0];
  const sign = x >>> 16 & 32768;
  const e = (x >>> 23 & 255) - 127 + 15;
  let m = x & 8388607;
  if (e <= 0) {
    if (e < -10) return sign;
    m |= 8388608;
    const s = 14 - e;
    return sign | m + (1 << s - 1) >>> s;
  }
  if (e >= 31) return sign | 31744;
  const h = sign | e << 10 | m >>> 13;
  return m & 4096 ? h + 1 : h;
}

// src/runtime/cpu-kernels.ts
var KERNELS = ["lin_f32", "lin_p16", "lin_i8", "im2col", "dw_norm", "vattn", "frame_in", "nsf_exc", "nsf_stft", "nsf_istft", "nsf_ola", "nsf_stft_direct"];
var PAGE = 65536;
var MAX_PAGES = 65536;
var CpuKernels = class _CpuKernels {
  constructor(memory, exports) {
    this.memory = memory;
    const base = exports["__heap_base"];
    if (!base) throw new Error("tts-cpu.wasm: __heap_base missing");
    this.top = align(base.value);
    const need = (n) => {
      const f = exports[n];
      if (typeof f !== "function") throw new Error(`tts-cpu.wasm: ${n} missing`);
      return f;
    };
    this.fn = Object.fromEntries(KERNELS.map((n) => [n, need(n)]));
  }
  /**
   * int8 layers converted to float32 panels at load (lin_p16, bit-identical to lin_i8): about 2-3% faster on one core,
   * but the wasm memory grows 47 -> 73 MB, so off by default (phones).
   */
  static i8Panels = false;
  top;
  fn;
  /** bytes of weights put (put*()) */
  weightBytes = 0;
  /** bytes: cpu/tts-cpu.wasm. Throws where WebAssembly SIMD is missing. */
  static async create(bytes) {
    const W = globalThis.WebAssembly;
    if (!W) throw new Error("WebAssembly \u304C\u3042\u308A\u307E\u305B\u3093");
    const memory = new W.Memory({ initial: 256, maximum: MAX_PAGES });
    const { instance } = await W.instantiate(bytes, { env: { memory } });
    return new _CpuKernels(memory, instance.exports);
  }
  /**
   * Node only: run every kernel in a native build of the same C source (native/x86) on this memory, with the same
   * arguments (byte offsets into the memory). The memory stays the wasm one (put / alloc / views are unchanged).
   */
  useNative(addon) {
    KERNELS.forEach((n, id) => {
      this.fn[n] = (...a) => addon.call(id, this.memory.buffer, ...a);
    });
  }
  /** bytes of the memory now */
  get bytes() {
    return this.memory.buffer.byteLength;
  }
  /** n bytes (16-aligned) above everything allocated so far; the memory grows when needed. */
  alloc(n) {
    const p = this.top;
    this.top = align(p + n);
    const have = this.memory.buffer.byteLength;
    if (this.top > have) this.memory.grow(Math.ceil((this.top - have) / PAGE));
    return p;
  }
  /** Runs f with allocations above the current top, then releases them (f's views must not be kept). */
  scratch(f) {
    const mark = this.top;
    try {
      return f();
    } finally {
      this.top = mark;
    }
  }
  /** A float32 view (made again after every alloc: a grown memory has a new buffer). */
  f32(p, n) {
    return new Float32Array(this.memory.buffer, p, n);
  }
  put(data) {
    const p = this.alloc(data.byteLength);
    new Uint8Array(this.memory.buffer, p, data.byteLength).set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
    this.weightBytes += data.byteLength;
    return p;
  }
  /** A uint32 view. */
  u32(p, n) {
    return new Uint32Array(this.memory.buffer, p, n);
  }
  /** float32 n floats; with data copied in. */
  floats(n, data) {
    const p = this.alloc(n * 4);
    if (data) this.f32(p, n).set(data.subarray(0, n));
    return p;
  }
  /**
   * A linear layer (scale: per output column, 1 for fp16 / float32; bias O). w: int8 [I, O4 * 4] as stored, fp16 bits or
   * float32 [I, O] (rows padded here to O4 * 4, as packLinear / WgslOwnTts.lin).
   */
  linear(kind, w, I, O, bias, scale) {
    const O4 = Math.ceil(O / 4);
    const S = O4 * 4;
    let wp;
    let lk;
    if (kind === "i8" && !_CpuKernels.i8Panels) {
      if (w.length !== I * S) throw new Error(`cpu linear: int8 ${w.length} values (want ${I} x ${S})`);
      wp = this.put(w);
      lk = "i8";
    } else if (kind === "i8") {
      if (w.length !== I * S) throw new Error(`cpu linear: int8 ${w.length} values (want ${I} x ${S})`);
      wp = this.put(packPanels(Float32Array, I, S, S, (i, o) => w[i * S + o]));
      lk = "p16";
    } else if (kind === "f16") {
      if (w.length !== I * O) throw new Error(`cpu linear: ${w.length} values (want ${I} x ${O})`);
      wp = this.put(packPanels(Float32Array, I, O, S, (i, o) => HALF[w[i * O + o]]));
      lk = "p16";
    } else {
      const pad = new Float32Array(I * S);
      if (w.length !== I * O) throw new Error(`cpu linear: ${w.length} values (want ${I} x ${O})`);
      for (let i = 0; i < I; i++) pad.set(w.subarray(i * O, (i + 1) * O), i * S);
      wp = this.put(pad);
      lk = "f32";
    }
    const sc = new Float32Array(S).fill(1);
    if (scale) sc.set(scale.subarray(0, Math.min(S, scale.length)));
    const b = new Float32Array(S);
    b.set(bias.subarray(0, Math.min(S, bias.length)));
    return { kind: lk, w: wp, scale: this.put(sc), bias: this.put(b), I, O, O4 };
  }
  /** y [T, O4 * 4] (+)= act(scale * x W + bias); x [T, I]; act 1 GELU, 2 ReLU; res 1 adds to y. */
  lin(L, x, T, y, act = 0, res = 0, bias = L.bias) {
    const f = L.kind === "i8" ? this.fn.lin_i8 : L.kind === "p16" ? this.fn.lin_p16 : this.fn.lin_f32;
    f(x, T, L.I, L.w, L.O4, L.scale, bias, y, act, res);
  }
  /** col [T, K * C]: col[t, k * C + c] = x[t + k - K / 2, c] (0 outside). */
  im2col(x, T, C, K, col) {
    this.fn.im2col(x, T, C, K, col);
  }
  /** y [T, D] = LayerNorm(conv ? dwconv_K(x) : x); prm as DW_NORM's. */
  dwNorm(x, T, D, K, conv, prm, y, eps) {
    this.scratch(() => this.fn.dw_norm(x, T, D, K, conv ? 1 : 0, prm, y, eps, this.alloc(K * D * 4)));
  }
  /** o [T, H * DH] = VITS relative attention of qkv [T, 3 * H * DH] (window W). */
  vattn(qkv, T, H, DH, W, relk, relv, o) {
    this.scratch(() => this.fn.vattn(qkv, T, H, DH, W, relk, relv, o, this.alloc(T * 4)));
  }
  /** y [F, D + 4] = [h[idx[f]] | extra[f]] (FRAME_IN). */
  frameIn(idx, F, D, h, extra, y) {
    this.fn.frame_in(idx, F, D, h, extra, y);
  }
  /** The NSF decoder's signal kernels (nsf-wgsl.ts EXC_*, STFT_FILTER, ISTFT, OLA). */
  nsf = {
    exc: (f0, T, noise, seed, ex) => this.fn.nsf_exc(f0, T, noise ? 1 : 0, seed, ex),
    stft: (ex, N, t0, nT, s, O, headOff, maxMag, Y, tab) => this.fn.nsf_stft(ex, N, t0, nT, s, O, headOff, maxMag, Y, tab),
    stftDirect: (ex, N, t0, nT, s, O, headOff, maxMag, noiseMax, Y, tab) => this.fn.nsf_stft_direct(ex, N, t0, nT, s, O, headOff, maxMag, noiseMax, Y, tab),
    istft: (Y, t0, nT, frames, fbase, tab) => this.fn.nsf_istft(Y, t0, nT, frames, fbase, tab),
    ola: (frames, fbase, T, o0, count, y, tab) => this.fn.nsf_ola(frames, fbase, T, o0, count, y, tab)
  };
};
function align(n) {
  return Math.ceil(n / 16) * 16;
}
function packPanels(Arr, I, O, S, at) {
  const pad = new Arr(I * S);
  const O16 = S & ~15;
  for (let i = 0; i < I; i++) for (let o = 0; o < O; o++) {
    const p = o < O16 ? (o >> 4) * I * 16 + i * 16 + (o & 15) : O16 * I + (o - O16 >> 2) * I * 4 + i * 4 + (o - O16 & 3);
    pad[p] = at(i, o);
  }
  return pad;
}

// src/runtime/nsf-weights.ts
var NSF = {
  zDim: 192,
  dim: 384,
  ffDim: 1152,
  layers: 8,
  kernel: 7,
  nFft: 2048,
  bins: 1025,
  hop: 512,
  sampleRate: 44100,
  lnEps: 1e-6,
  maxMag: 100,
  /** cap of the noise gain exp(log G) for noiseBranch 'direct' (the training clamp) */
  noiseMaxMag: 1e4,
  f0zDim: 192,
  f0zFf: 576,
  f0zLayers: 4
};
var TRUNK = { prefix: "", C: NSF.zDim + 2, D: NSF.dim, F: NSF.ffDim, layers: NSF.layers };
var F0Z = { prefix: "f0z.", C: NSF.zDim, D: NSF.f0zDim, F: NSF.f0zFf, layers: NSF.f0zLayers };
function nsfHeadRows(meta) {
  if (meta.noiseBranch === void 0) return 3;
  if (meta.noiseBranch !== "direct") throw new Error(`nsf.json: unknown noiseBranch ${String(meta.noiseBranch)}`);
  if (meta.noiseMaxMag !== void 0 && meta.noiseMaxMag !== NSF.noiseMaxMag) throw new Error(`nsf.json: noiseMaxMag ${meta.noiseMaxMag} (this runtime: ${NSF.noiseMaxMag})`);
  return 5;
}
function nsfDirectNoise(W) {
  const n = W["head.b"]?.length;
  if (n === 5 * NSF.bins) return true;
  if (n === 3 * NSF.bins) return false;
  throw new Error(`nsf weights: head.b has ${n} values (want ${3 * NSF.bins} or ${5 * NSF.bins})`);
}
var DEFAULT_NSF_F0_NORM = { logF0Mean: 5.43, logF0Std: 0.25 };
var DEFAULT_NSF_OUTPUT_GAIN = 1;
var NSF_LIMIT_KNEE = 0.8;
var NSF_LIMIT_CEILING = 0.95;
function applyOutputLevel(audio, gain) {
  if (gain === 1) return audio;
  const k = NSF_LIMIT_KNEE, span = NSF_LIMIT_CEILING - NSF_LIMIT_KNEE, limit = gain > 1;
  for (let i = 0; i < audio.length; i++) {
    let y = audio[i] * gain;
    if (limit) {
      const a = Math.abs(y);
      if (a > k) y = Math.sign(y) * (k + span * Math.tanh((a - k) / span));
    }
    audio[i] = Math.fround(y);
  }
  return audio;
}
function nsfOutputGain(meta) {
  const g = meta.outputGain ?? DEFAULT_NSF_OUTPUT_GAIN;
  if (!Number.isFinite(g) || !(g > 0)) throw new Error(`nsf.json: bad outputGain ${g}`);
  return g;
}
function nsfF0Norm(meta) {
  const n = { logF0Mean: meta.logF0Mean ?? DEFAULT_NSF_F0_NORM.logF0Mean, logF0Std: meta.logF0Std ?? DEFAULT_NSF_F0_NORM.logF0Std };
  if (!Number.isFinite(n.logF0Mean) || !(n.logF0Std > 0)) throw new Error(`nsf.json: bad logF0Mean / logF0Std ${n.logF0Mean} / ${n.logF0Std}`);
  return n;
}
function nsfExportToWeights(meta, bin) {
  const byName = new Map(meta.tensors.map((t) => [t.name, t]));
  const used = /* @__PURE__ */ new Set();
  const get = (name, size) => {
    const t = byName.get(name);
    if (!t) throw new Error(`nsf weights: ${name} missing`);
    const n = t.shape.reduce((a, b) => a * b, 1);
    if (n !== size) throw new Error(`nsf weights: ${name} has ${n} values (want ${size})`);
    used.add(name);
    const out = new Float32Array(n);
    if (meta.dtype === "fp16") {
      const h = new Uint16Array(bin, t.offset, n);
      for (let i = 0; i < n; i++) out[i] = HALF[h[i]];
    } else out.set(new Float32Array(bin, t.offset, n));
    return out;
  };
  const transpose = (w2, O, I, colScale) => {
    const r = new Float32Array(I * O);
    for (let o = 0; o < O; o++) {
      const s = colScale ? colScale[o] : 1;
      for (let i = 0; i < I; i++) r[i * O + o] = w2[o * I + i] * s;
    }
    return r;
  };
  const cat = (...a) => {
    const r = new Float32Array(a.reduce((n, x) => n + x.length, 0));
    let k = 0;
    for (const x of a) {
      r.set(x, k);
      k += x.length;
    }
    return r;
  };
  const K = NSF.kernel;
  const w = {};
  for (const [net, src] of [[TRUNK, "nsf."], [F0Z, "f0z."]]) {
    const p = net.prefix;
    const { C, D, F } = net;
    const ew = get(`${src}embed.weight`, D * C * K);
    const embed = new Float32Array(K * C * D);
    for (let o = 0; o < D; o++) for (let c = 0; c < C; c++) for (let k = 0; k < K; k++) embed[(k * C + c) * D + o] = ew[(o * C + c) * K + k];
    w[`${p}embed.w`] = embed;
    w[`${p}embed.b`] = get(`${src}embed.bias`, D);
    w[`${p}embed.norm`] = cat(get(`${src}norm.weight`, D), get(`${src}norm.bias`, D));
    for (let l = 0; l < net.layers; l++) {
      const b = `${src}blocks.${l}.`;
      const gamma = get(`${b}gamma`, D);
      w[`${p}${l}.dw`] = cat(get(`${b}dwconv.weight`, D * K), get(`${b}dwconv.bias`, D), get(`${b}norm.weight`, D), get(`${b}norm.bias`, D));
      w[`${p}${l}.pw1.w`] = transpose(get(`${b}pw1.weight`, F * D), F, D);
      w[`${p}${l}.pw1.b`] = get(`${b}pw1.bias`, F);
      w[`${p}${l}.pw2.w`] = transpose(get(`${b}pw2.weight`, D * F), D, F, gamma);
      const pb = get(`${b}pw2.bias`, D);
      for (let o = 0; o < D; o++) pb[o] = pb[o] * gamma[o];
      w[`${p}${l}.pw2.b`] = pb;
    }
  }
  w["final.norm"] = cat(get("nsf.final_norm.weight", NSF.dim), get("nsf.final_norm.bias", NSF.dim));
  const rows = nsfHeadRows(meta) * NSF.bins;
  w["head.w"] = transpose(get("nsf.out.weight", rows * NSF.dim), rows, NSF.dim);
  w["head.b"] = get("nsf.out.bias", rows);
  w["f0z.out.w"] = transpose(get("f0z.out.weight", 2 * NSF.f0zDim), 2, NSF.f0zDim);
  w["f0z.out.b"] = get("f0z.out.bias", 2);
  const unused = meta.tensors.map((t) => t.name).filter((n) => !used.has(n));
  if (unused.length) throw new Error(`nsf weights: unused tensors ${unused.join(", ")}`);
  return w;
}

// src/runtime/cpu-nsf.ts
var CpuNsfDecoder = class {
  constructor(k, W, seed = 1234, f0Norm = DEFAULT_NSF_F0_NORM, outputGain = 1) {
    this.k = k;
    this.seed = seed;
    this.f0Norm = f0Norm;
    this.outputGain = outputGain;
    const need = (n) => {
      const v = W[n];
      if (!v) throw new Error(`nsf weight ${n} missing`);
      return v;
    };
    const lin = (w, b, I, O) => {
      const f = need(w);
      const h = new Uint16Array(f.length);
      for (let i = 0; i < f.length; i++) h[i] = toHalf(f[i]);
      return k.linear("f16", h, I, O, need(b));
    };
    const net = (n) => ({
      embed: lin(`${n.prefix}embed.w`, `${n.prefix}embed.b`, NSF.kernel * n.C, n.D),
      embedNorm: k.put(need(`${n.prefix}embed.norm`)),
      blocks: Array.from({ length: n.layers }, (_, l) => ({
        dw: k.put(need(`${n.prefix}${l}.dw`)),
        pw1: lin(`${n.prefix}${l}.pw1.w`, `${n.prefix}${l}.pw1.b`, n.D, n.F),
        pw2: lin(`${n.prefix}${l}.pw2.w`, `${n.prefix}${l}.pw2.b`, n.F, n.D)
      }))
    });
    this.f0z = net(F0Z);
    this.f0zOut = lin("f0z.out.w", "f0z.out.b", NSF.f0zDim, 2);
    this.trunk = net(TRUNK);
    this.finalNorm = k.put(need("final.norm"));
    this.direct = nsfDirectNoise(W);
    this.head = lin("head.w", "head.b", NSF.dim, (this.direct ? 5 : 3) * NSF.bins);
    const tab = new Float32Array(2 * NSF.nFft);
    for (let i = 0; i < NSF.nFft; i++) {
      tab[i] = Math.cos(2 * Math.PI * i / NSF.nFft);
      tab[NSF.nFft + i] = Math.sin(2 * Math.PI * i / NSF.nFft);
    }
    this.tab = k.put(tab);
  }
  f0z;
  f0zOut;
  trunk;
  finalNorm;
  head;
  /** noiseBranch 'direct' (head 5 * 1025, no white noise), else the white-noise decoder */
  direct;
  /** cos (2048) | sin (2048) of 2 pi k / 2048 */
  tab;
  /** embed conv + LN + ConvNeXt blocks: src [T, C] -> x [T, D] (in scratch). */
  convnext(n, w, src, T) {
    const k = this.k;
    const col = k.floats(T * NSF.kernel * n.C);
    const x = k.floats(T * n.D);
    const h = k.floats(T * n.D);
    const a = k.floats(T * n.F);
    k.im2col(src, T, n.C, NSF.kernel, col);
    k.lin(w.embed, col, T, h);
    k.dwNorm(h, T, n.D, NSF.kernel, false, w.embedNorm, x, NSF.lnEps);
    for (const b of w.blocks) {
      k.dwNorm(x, T, n.D, NSF.kernel, true, b.dw, h, NSF.lnEps);
      k.lin(b.pw1, h, T, a, 1);
      k.lin(b.pw2, a, T, x, 0, 1);
    }
    return x;
  }
  /** z [T, 192] -> audio [T * 512] and the frame F0 [T]. */
  run(z, T, opt = {}) {
    if (T < 3) throw new Error(`nsf decoder T ${T} (3..)`);
    const k = this.k;
    const N = T * NSF.hop;
    const ms = {};
    let at = performance.now();
    const lap = (name) => {
      const t = performance.now();
      ms[name] = +(t - at).toFixed(1);
      at = t;
    };
    return k.scratch(() => {
      const zp = k.floats(T * NSF.zDim, z);
      let f0;
      if (opt.f0) f0 = opt.f0.slice(0, T);
      else {
        f0 = new Float32Array(T);
        k.scratch(() => {
          const x = this.convnext(F0Z, this.f0z, zp, T);
          const o = k.floats(T * 4);
          k.lin(this.f0zOut, x, T, o);
          const ov = k.f32(o, T * 4);
          for (let t = 0; t < T; t++) f0[t] = ov[4 * t + 1] > 0 ? Math.fround(Math.exp(ov[4 * t] * this.f0Norm.logF0Std + this.f0Norm.logF0Mean)) : 0;
        });
      }
      lap("f0z");
      const C = NSF.zDim + 2;
      const head = k.floats(T * this.head.O4 * 4);
      k.scratch(() => {
        const tin = k.floats(T * C);
        const tv = k.f32(tin, T * C);
        const zv = k.f32(zp, T * NSF.zDim);
        for (let t = 0; t < T; t++) {
          const f = f0[t];
          const v = f > 0 ? 1 : 0;
          tv.set(zv.subarray(t * NSF.zDim, (t + 1) * NSF.zDim), t * C);
          tv[t * C + NSF.zDim] = (Math.log(Math.max(f, 1)) - this.f0Norm.logF0Mean) / this.f0Norm.logF0Std * v;
          tv[t * C + NSF.zDim + 1] = v;
        }
        const x = this.convnext(TRUNK, this.trunk, tin, T);
        const h = k.floats(T * NSF.dim);
        k.dwNorm(x, T, NSF.dim, NSF.kernel, false, this.finalNorm, h, NSF.lnEps);
        k.lin(this.head, h, T, head);
      });
      lap("trunk");
      const f0p = k.floats(T, f0);
      const ex = k.floats(2 * N);
      if (opt.noise) {
        const e = k.f32(ex, 2 * N);
        for (let i = 0; i < N; i++) e[2 * i + 1] = opt.noise[i];
      }
      k.nsf.exc(f0p, T, !this.direct && !opt.noise, this.seed, ex);
      lap("source");
      const Y = k.floats(T * NSF.bins * 2);
      if (this.direct) k.nsf.stftDirect(ex, N, 0, T, head, this.head.O4 * 4, 0, NSF.maxMag, NSF.noiseMaxMag, Y, this.tab);
      else k.nsf.stft(ex, N, 0, T, head, this.head.O4 * 4, 0, NSF.maxMag, Y, this.tab);
      lap("filter");
      const frames = k.floats(T * NSF.nFft);
      k.nsf.istft(Y, 0, T, frames, 0, this.tab);
      const y = k.floats(N);
      k.nsf.ola(frames, 0, T, 0, N, y, this.tab);
      const audio = k.f32(y, N).slice();
      applyOutputLevel(audio, this.outputGain);
      lap("istft");
      return { audio, f0, ms };
    });
  }
};

// src/runtime/cpu-tts.ts
var MAX_CHARS = 256;
var MAX_PHONES = 512;
var MAX_FRAMES = 2048;
var CpuOwnTts = class _CpuOwnTts {
  constructor(k, meta, bin, nsf, f0Norm, outputGain) {
    this.k = k;
    this.meta = meta;
    this.bin = bin;
    meta.vocab.forEach((ch, i) => this.cid.set(ch, i + 2));
    meta.symbols.forEach((s, i) => this.symbolId.set(s, i));
    this.punct = new Set(meta.punctuation);
    const S = meta.shape;
    const layer = (n, D, ff, kin) => ({
      qkv: this.lin(`${n}.qkv`, D, 3 * D),
      o: this.lin(`${n}.o`, D, D),
      ff1: this.lin(`${n}.ff1`, kin * D, ff),
      ff2: this.lin(`${n}.ff2`, kin * ff, D),
      relk: k.put(this.f32(`${n}.relk`)),
      relv: k.put(this.f32(`${n}.relv`)),
      ln1: k.put(this.f32(`${n}.ln1`)),
      ln2: k.put(this.f32(`${n}.ln2`))
    });
    this.g2pLn = k.put(this.f32("g2p.ln"));
    this.g2pLayers = Array.from({ length: S.g2p.layers }, (_, l) => layer(`g2p.l${l}`, S.g2p.dim, S.g2p.ff, 1));
    this.g2pHead = this.lin("g2p.head", S.g2p.dim, S.g2p.slots * (S.g2p.phoneClasses + S.g2p.marks));
    this.predLn = k.put(this.f32("pred.ln"));
    this.predLayers = Array.from({ length: S.pred.layers }, (_, l) => layer(`pred.l${l}`, S.pred.dim, S.pred.ff, S.pred.kernel));
    this.predHead = this.lin("pred.head", S.pred.dim, 4);
    this.genInp = this.lin("gen.inp", S.pred.dim + S.gen.extra, S.gen.dim);
    this.genLayers = Array.from({ length: S.gen.layers }, (_, l) => ({
      dw: k.put(this.f32(`gen.l${l}.dw`)),
      pw1: this.lin(`gen.l${l}.pw1`, S.gen.dim, S.gen.ff),
      pw2: this.lin(`gen.l${l}.pw2`, S.gen.ff, S.gen.dim)
    }));
    this.genNorm = k.put(this.f32("gen.norm"));
    this.genOut = this.lin("gen.out", S.gen.dim, S.gen.z);
    this.decoder = new CpuNsfDecoder(k, nsf, void 0, f0Norm, outputGain);
  }
  cid = /* @__PURE__ */ new Map();
  symbolId = /* @__PURE__ */ new Map();
  punct;
  g2pLn;
  g2pLayers;
  g2pHead;
  predLn;
  predLayers;
  predHead;
  genInp;
  genLayers;
  genNorm;
  genOut;
  decoder;
  /** the predictor's hidden [P, Dp] of the last predict() (scratch-free: kept for the generator) */
  hidden = new Float32Array(0);
  /**
   * f0Norm: the decoder's log-F0 normalisation (nsfF0Norm of its nsf.json; omitted = 「全力 マリン」's).
   * outputGain: the decoder's output level (nsfOutputGain of its nsf.json; omitted = 1).
   */
  static async create(wasm, meta, bin, nsf, f0Norm, outputGain) {
    return new _CpuOwnTts(await CpuKernels.create(wasm), meta, bin, nsf, f0Norm, outputGain);
  }
  tensor(name) {
    const t = this.meta.tensors.find((x) => x.name === name);
    if (!t) throw new Error(`own tts tensor ${name} missing`);
    return t;
  }
  f32(name) {
    const t = this.tensor(name);
    if (t.dtype !== "f32") throw new Error(`own tts tensor ${name}: ${t.dtype}`);
    return new Float32Array(this.bin, t.offset, t.bytes / 4);
  }
  /** As WgslOwnTts.lin: int8 `.q` [I, O4 * 4] with `.s`, or fp16 `.w` [I, O]; `.b`. */
  lin(name, I, O) {
    const bias = this.f32(`${name}.b`);
    const q = this.meta.tensors.find((t2) => t2.name === `${name}.q`);
    if (q) {
      if (q.shape[0] !== I || q.shape[1] !== Math.ceil(O / 4) * 4) throw new Error(`own tts ${name}.q shape ${q.shape}`);
      return this.k.linear("i8", new Int8Array(this.bin, q.offset, q.bytes), I, O, bias, this.f32(`${name}.s`));
    }
    const t = this.tensor(`${name}.w`);
    if (t.dtype !== "f16" || t.shape[0] !== I || t.shape[1] !== O) throw new Error(`own tts ${name}.w shape ${t.shape}`);
    return this.k.linear("f16", new Uint16Array(this.bin, t.offset, I * O), I, O, bias);
  }
  /** LN -> layers (attention, FFN as k-conv when kin > 1); x0 [T, D] in -> x [T, D] (scratch). */
  encoder(x0, T, D, H, ff, kin, ln, layers) {
    const k = this.k;
    const eps = this.meta.shape.lnEps;
    const x = k.floats(T * D);
    const x2 = k.floats(T * D);
    const qkv = k.floats(T * 3 * D);
    const att = k.floats(T * D);
    const f = k.floats(T * ff);
    const col = kin > 1 ? k.floats(T * kin * Math.max(D, ff)) : 0;
    k.dwNorm(x0, T, D, 0, false, ln, x, eps);
    for (const L of layers) {
      k.lin(L.qkv, x, T, qkv);
      k.vattn(qkv, T, H, D / H, this.meta.shape.window, L.relk, L.relv, att);
      k.lin(L.o, att, T, x, 0, 1);
      k.dwNorm(x, T, D, 0, false, L.ln1, x2, eps);
      if (kin > 1) {
        k.im2col(x2, T, D, kin, col);
        k.lin(L.ff1, col, T, f, 2);
        k.im2col(f, T, ff, kin, col);
        k.lin(L.ff2, col, T, x2, 0, 1);
      } else {
        k.lin(L.ff1, x2, T, f, 1);
        k.lin(L.ff2, f, T, x2, 0, 1);
      }
      k.dwNorm(x2, T, D, 0, false, L.ln2, x, eps);
    }
    return x;
  }
  g2p(ids) {
    const g = this.meta.shape.g2p;
    const N = ids.length;
    if (N < 1 || N > MAX_CHARS) throw new Error(`own tts: ${N} chars (max ${MAX_CHARS})`);
    const D = g.dim;
    const q = this.tensor("g2p.emb.q");
    const emb = new Int8Array(this.bin, q.offset, q.bytes);
    const sc = this.f32("g2p.emb.s");
    const O = g.slots * (g.phoneClasses + g.marks);
    const k = this.k;
    const logits = k.scratch(() => {
      const xin = k.floats(N * D);
      const xv = k.f32(xin, N * D);
      ids.forEach((id, i) => {
        for (let c = 0; c < D; c++) xv[i * D + c] = id === this.meta.charPad ? 0 : emb[id * D + c] * sc[id];
      });
      const x = this.encoder(xin, N, D, g.heads, g.ff, 1, this.g2pLn, this.g2pLayers);
      const O4 = this.g2pHead.O4 * 4;
      const y = k.floats(N * O4);
      k.lin(this.g2pHead, x, N, y);
      const raw = k.f32(y, N * O4);
      const out = new Float32Array(N * O);
      for (let i = 0; i < N; i++) out.set(raw.subarray(i * O4, i * O4 + O), i * O);
      return out;
    });
    const nP = g.slots * g.phoneClasses;
    const argmax = (o, n) => {
      let b = 0;
      for (let j = 1; j < n; j++) if (logits[o + j] > logits[o + b]) b = j;
      return b;
    };
    return ids.map((_, i) => {
      const r = [];
      for (let s = 0; s < g.slots; s++) r.push(argmax(i * O + s * g.phoneClasses, g.phoneClasses));
      for (let s = 0; s < g.slots; s++) r.push(argmax(i * O + nP + s * g.marks, g.marks));
      return r;
    });
  }
  predict(input, blend, blendAt) {
    const p = this.meta.shape.pred;
    const Dp = p.dim;
    const P = input.phones.length;
    if (P > MAX_PHONES) throw new Error(`own tts: ${P} phones (max ${MAX_PHONES})`);
    const emb = this.f32("pred.emb");
    const acc = this.f32("pred.accent");
    const sty = this.f32("pred.style");
    const style = new Float32Array(Dp);
    emotionNames.forEach((n, i) => {
      const w = blend[n];
      if (w) for (let c = 0; c < Dp; c++) style[c] = style[c] + w * sty[i * Dp + c];
    });
    const k = this.k;
    return k.scratch(() => {
      const xin = k.floats(P * Dp);
      const xv = k.f32(xin, P * Dp);
      for (let i = 0; i < P; i++) {
        const id = this.symbolId.get(input.phones[i]);
        if (id === void 0) throw new Error(`own tts: phone ${input.phones[i]} not in the symbols`);
        const a = [input.acc.tone[i], input.acc.nucleus[i], input.acc.boundary[i], input.acc.pos[i]];
        if (blendAt) {
          const b = blendAt(P > 1 ? i / (P - 1) : 0);
          style.fill(0);
          emotionNames.forEach((n, j) => {
            const w = b[n];
            if (w) for (let c = 0; c < Dp; c++) style[c] = style[c] + w * sty[j * Dp + c];
          });
        }
        for (let c = 0; c < Dp; c++) xv[i * Dp + c] = emb[id * Dp + c] + a[0] * acc[c] + a[1] * acc[Dp + c] + a[2] * acc[2 * Dp + c] + a[3] * acc[3 * Dp + c] + style[c];
      }
      const x = this.encoder(xin, P, Dp, p.heads, p.ff, p.kernel, this.predLn, this.predLayers);
      this.hidden = k.f32(x, P * Dp).slice();
      const y = k.floats(P * 4);
      k.lin(this.predHead, x, P, y);
      return k.f32(y, P * 4).slice();
    });
  }
  /** z [F, 192] of frame rows (the hidden of the last predict()). */
  generate(pr, blend) {
    const S = this.meta.shape;
    const n = S.gen;
    const Dp = S.pred.dim;
    const { idx, extra } = frameRows(pr);
    const F = idx.length;
    if (F > MAX_FRAMES) throw new Error(`own tts: ${F} frames (max ${MAX_FRAMES})`);
    const k = this.k;
    return k.scratch(() => {
      const ip = k.alloc(F * 4);
      k.u32(ip, F).set(idx);
      const hp = k.floats(this.hidden.length, this.hidden);
      const ep = k.floats(F * 4, extra);
      const gin = k.floats(F * (Dp + n.extra));
      k.frameIn(ip, F, Dp, hp, ep, gin);
      const bias = k.f32(this.genInp.bias, this.genInp.O4 * 4).slice();
      const gs = this.f32("gen.style");
      emotionNames.forEach((e, i) => {
        const w = blend[e];
        if (w) for (let c = 0; c < n.dim; c++) bias[c] = bias[c] + w * gs[i * n.dim + c];
      });
      const bp = k.floats(bias.length, bias);
      const gx = k.floats(F * n.dim);
      const gh = k.floats(F * n.dim);
      const ga = k.floats(F * n.ff);
      k.lin(this.genInp, gin, F, gx, 0, 0, bp);
      for (const L of this.genLayers) {
        k.dwNorm(gx, F, n.dim, n.kernel, true, L.dw, gh, S.lnEps);
        k.lin(L.pw1, gh, F, ga, 1);
        k.lin(L.pw2, ga, F, gx, 0, 1);
      }
      k.dwNorm(gx, F, n.dim, 0, false, this.genNorm, gh, S.lnEps);
      const z = k.floats(F * this.genOut.O4 * 4);
      k.lin(this.genOut, gh, F, z);
      const O4 = this.genOut.O4 * 4;
      const zv = k.f32(z, F * O4);
      const out = new Float32Array(F * n.z);
      for (let f = 0; f < F; f++) out.set(zv.subarray(f * O4, f * O4 + n.z), f * n.z);
      return out;
    });
  }
  /** G2P labels of text (normalized, after dictionary L1), as WgslOwnTts.analyze. */
  analyze(text, dict = [], latin = true, numbers = "rule") {
    const norm = normalizeOwnText(text, { latin, amounts: numbersToAmounts(numbers) });
    const d0 = applyOwnDict(norm, dict, latin);
    const d = d0;
    const ids = [];
    const unknown = [];
    const inp = withEndMark(d.text, this.punct);
    for (const ch of inp.text) {
      const id = this.cid.get(ch);
      if (id === void 0) unknown.push(ch);
      ids.push(id ?? this.meta.charUnk);
    }
    const g0 = slotsToPhones(this.g2p(ids), this.meta, this.meta.shape.g2p.slots);
    const g = inp.added ? dropEndMark(g0) : g0;
    return { norm, g2pText: d.text, unknown, g2p: g, ...dictLabels(g, d.matches, this.meta.kana) };
  }
  /** One sentence to audio (44.1 kHz): the same steps and options as WgslOwnTts.speak (no stream). */
  speak(text, o) {
    const t0 = performance.now();
    const settings = voiceDictSettings(o.settings, this.meta);
    const a = this.analyze(text, o.dict ?? [], o.latin ?? true, o.numbers ?? "rule");
    const t1 = performance.now();
    const phones = o.labels?.phones ?? a.phones;
    const marks = o.labels?.marks ?? a.marks;
    const words = o.labels ? a.words.filter((w) => w.b <= phones.length) : a.words;
    const strength = o.strength ?? 1;
    let base = null;
    if (words.some((w) => w.entry.accent !== void 0) && a.aligned && !o.labels) {
      const inB = predictorInput(a.g2p.phones, a.g2p.marks, this.punct);
      base = prosodyFromHead(inB, this.predict(inB, o.blend), this.meta, o.blend, strength);
    }
    const inp = predictorInput(phones, marks, this.punct);
    const pr = prosodyFromHead(inp, this.predict(inp, o.blend, o.blendAt), this.meta, o.blend, strength);
    if (o.blendAt) {
      const P = pr.phones.length;
      pr.phones.forEach((_, i) => {
        const { B, H, D } = templateParams(this.meta, o.blendAt(P > 1 ? i / (P - 1) : 0));
        pr.template[i] = B + H * pr.acc.tone[i] - D * pr.acc.pos[i];
        pr.f0[i] = pr.template[i] + strength * pr.dev[i];
      });
    }
    let { f0, dur } = { f0: pr.f0, dur: pr.dur };
    if (words.length) ({ f0, dur } = dictProsody(base ?? pr, pr, words, this.meta, o.blend, settings));
    if (o.f0Add) f0 = f0.map((v, i) => v + (i > 0 && i <= o.f0Add.length ? o.f0Add[i - 1] : 0));
    if (o.durScale) dur = dur.map((v, i) => i > 0 && i <= o.durScale.length ? Math.max(1, Math.round(v * o.durScale[i - 1])) : v);
    ({ f0, dur } = applySpeedPitch(f0, dur, o.speed, o.pitch));
    const t2 = performance.now();
    const rows = { dur, f0, energy: pr.energy, voiced: pr.voiced };
    let z;
    if (!o.blendAt) z = this.generate(rows, o.blend);
    else {
      const zs = [];
      for (let k = 0; k < CURVE_ANCHORS; k++) zs.push(this.generate(rows, o.blendAt(k / (CURVE_ANCHORS - 1))));
      const Dz = this.meta.shape.gen.z;
      const F2 = zs[0].length / Dz;
      z = new Float32Array(F2 * Dz);
      for (let t = 0; t < F2; t++) {
        const u = (F2 > 1 ? t / (F2 - 1) : 0) * (CURVE_ANCHORS - 1);
        const k = Math.min(CURVE_ANCHORS - 2, Math.floor(u));
        const h = u - k;
        const za = zs[k], zb = zs[k + 1];
        for (let c = 0; c < Dz; c++) z[t * Dz + c] = (1 - h) * za[t * Dz + c] + h * zb[t * Dz + c];
      }
    }
    const F = z.length / this.meta.shape.gen.z;
    const t3 = performance.now();
    const T = Math.max(3, F);
    let zz = z;
    if (T > F) {
      zz = new Float32Array(T * NSF_Z);
      zz.set(z);
      for (let f = F; f < T; f++) zz.set(z.subarray((F - 1) * NSF_Z, F * NSF_Z), f * NSF_Z);
    }
    const dec = this.decoder.run(zz, T);
    const audio = T > F ? dec.audio.slice(0, F * 512) : dec.audio;
    const t4 = performance.now();
    let nan = 0;
    for (const v of audio) if (!Number.isFinite(v)) nan++;
    const r = (v) => +v.toFixed(1);
    return {
      norm: a.norm,
      unknown: a.unknown,
      g2p: { phones: a.g2p.phones, marks: a.g2p.marks },
      phones,
      marks,
      words,
      prosody: pr,
      f0,
      dur,
      audio,
      timing: { g2pMs: r(t1 - t0), predMs: r(t2 - t1), genMs: r(t3 - t2), decoderMs: r(t4 - t3), totalMs: r(t4 - t0), frames: F, nan }
    };
  }
};
var NSF_Z = 192;
var CURVE_ANCHORS = 9;

// src/runtime/speak-options.ts
function curveFn(points) {
  const n = points.length - 1;
  return (x) => {
    const u = Math.min(1, Math.max(0, x)) * n;
    const k = Math.min(n - 1, Math.floor(u));
    const h = u - k;
    const a = points[k], b = points[k + 1];
    return Object.fromEntries(Object.keys(a).map((key) => [key, (1 - h) * a[key] + h * b[key]]));
  };
}

// src/runtime/cpu-worker.ts
var scope = self;
var tts = null;
scope.onmessage = (e) => {
  const m = e.data;
  void (async () => {
    try {
      if (m.type === "load") {
        tts = await CpuOwnTts.create(m.wasm, m.meta, m.bin, nsfExportToWeights(m.nsfMeta, m.nsfBin), nsfF0Norm(m.nsfMeta), nsfOutputGain(m.nsfMeta));
        scope.postMessage({ type: "ready", id: m.id });
        return;
      }
      if (!tts) throw new Error("cpu tts not loaded");
      if (m.type === "analyze") {
        scope.postMessage({ type: "analyzed", id: m.id, result: tts.analyze(m.text, m.dict, true, m.numbers ?? "rule") });
        return;
      }
      const { curve, ...o } = m.options;
      const blendAt = curve ? curveFn(curve) : void 0;
      const r = tts.speak(m.text, { ...o, ...blendAt ? { blendAt } : {} });
      scope.postMessage({ type: "spoken", id: m.id, result: r }, [r.audio.buffer]);
    } catch (err) {
      scope.postMessage({ type: "error", id: m.id, message: err instanceof Error ? err.message : String(err) });
    }
  })();
};
