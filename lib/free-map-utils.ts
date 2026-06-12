import tariffData from "@/tariff.json";

export type Coordinates = { lat: number; lng: number };
export type BoundarySpec = {
  name: string;
  center: Coordinates;
  radiusMeters: number;
  fillColor: string;
  strokeColor: string;
};

const DEFAULT_REGION = "Mati, Davao Oriental, Philippines";

// Direct coordinate mappings for specific locations
export const LOCATION_COORDINATES: Record<string, Coordinates> = {
  "Mati Centennial Transport Terminal Complex": { lat: 6.957623893743921, lng: 126.20763301844966 },
  "Bilawan 1": { lat: 6.954816796883176, lng: 126.19781997350098 },
  "Bilawan 2": { lat: 6.952934147581488, lng: 126.1961232380653 },
  "Tagawisan": { lat: 6.948338005054123, lng: 126.19282702742036 },
  "Sudlon": { lat: 6.985377966840191, lng: 126.19054989254477 },
  "Chan Village": { lat: 6.957638740497987, lng: 126.20147199540105 },
  "Badas Elementary School": { lat: 6.926183852754913, lng: 126.17854475914766 },
  "Barracks": { lat: 6.953815330435544, lng: 126.26512054189864 },
  "Basu Elementary School": { lat: 6.914436942839824, lng: 126.18390975493301 },
  "Camansi": { lat: 6.935791481005792, lng: 126.18309777236358 },
  "Capitol Hill": { lat: 6.947828611327609, lng: 126.22693309263936 },
  "City of Mati": { lat: 6.951253, lng: 126.2189 },
  "Clergy": { lat: 6.950517207440365, lng: 126.21889815305639 },
  "GSIS Mati": { lat: 6.9442292993281, lng: 126.26589574157546 },
  "Interco Santo Niño": { lat: 6.94334324303883, lng: 126.23905004756516 },
  "Lopez Subdivision": { lat: 6.9446317444264105, lng: 126.23641957952694 },
  "MCTTC": { lat: 6.946521871720687, lng: 126.23630208877609 },
  "Madang Public Market": { lat: 6.95717062335118, lng: 126.20761995549336 },
  "Badas, Mati, Davao Oriental": { lat: 6.921535120852176, lng: 126.17862444007106 },
  "Colegio De San Agustin": { lat: 6.937825148939346, lng: 126.26480524513596 },
  "DAR Mati": { lat: 6.958015344446642, lng: 126.20628314340084 },
  "DOPMC": { lat: 6.943906005910324, lng: 126.24330575291205 },
  "Dahican Beach": { lat: 6.930401556695943, lng: 126.28130742959345 },
  "Dahican Elementary School": { lat: 6.9368949263640785, lng: 126.27511100615732 },
  "Daticor": { lat: 6.944653610767987, lng: 126.23278952502747 },
  "Daticor Crossing": { lat: 6.944554564890613, lng: 126.23273478464961 },
  "Davao Oriental State University": { lat: 6.932446681606587, lng: 126.25376015734334 },
  "DAR": { lat: 6.960768581816497, lng: 126.20767702256322 },
  "DepEd Mati": { lat: 6.944176043862024, lng: 126.26013241259666 },
  "DepED": { lat: 6.946961908664543, lng: 126.25907567404943 },
  "Limatoc": { lat: 6.94876964372599, lng: 126.22509288005709 },
  "SP": { lat: 6.952124272949416, lng: 126.21608058893666 },
  "Upper Salasar": { lat: 6.952889242118108, lng: 126.22142692423701 },
  "Echavia": { lat: 6.946565625325872, lng: 126.22999206591199 },
  "Guingona": { lat: 6.939903841851197, lng: 126.23812981494456 },
  "Interco": { lat: 6.941920946610333, lng: 126.23858272608867 },
  "Interco Drive": { lat: 6.94186769568404, lng: 126.23853981074487 },
  "Interco Sto. Nino": { lat: 6.943417505773906, lng: 126.23972734884575 },
  "Iris Beach": { lat: 6.923833102594471, lng: 126.18334695255952 },
  "LTO Mati": { lat: 6.947605027330871, lng: 126.26704732246985 },
  "Lemente Village": { lat: 6.954368924688395, lng: 126.20520936444281 },
  "Lower Bliss": { lat: 6.958198861721711, lng: 126.22302739401134 },
  "Lower Salazar": { lat: 6.952354744641177, lng: 126.2206758433601 },
  "Magsaysay": { lat: 6.949726334718469, lng: 126.22304526887703 },
  "Magay Don Martin Marundan": { lat: 6.986341719562542, lng: 126.25431708569873 },
  "Maitum": { lat: 6.931445353628003, lng: 126.25737456283389 },
  "Mapantad": { lat: 6.975275036748019, lng: 126.22784708376095 },
  "Martinez Subdivision": { lat: 6.940410080038093, lng: 126.25001118194623 },
  "Matiao": { lat: 6.954449703218436, lng: 126.23610790995451 },
  "Matiao School": { lat: 6.955408193357545, lng: 126.22761067181915 },
  "Matiao School Zone": { lat: 6.949323609172015, lng: 126.23145166014439 },
  "Menzi": { lat: 6.953602777441625, lng: 126.26426290906161 },
  "Mati Poblacion": { lat: 6.951543845732194, lng: 126.21836511540316 },
  "Mati North Bound Terminal": { lat: 6.949463911598193, lng: 126.22023308373709 },
  "Mati Southbound Terminal, Mati, Davao Oriental": { lat: 6.957650906082291, lng: 126.20769267975912 },
  "NASA": { lat: 6.929548483601693, lng: 126.28098941871848 },
  "NHA": { lat: 6.947253521518188, lng: 126.26240647264763 },
  "Old Barangay Site": { lat: 6.935117857838809, lng: 126.2774748150346 },
  "Pahamutang": { lat: 6.93855932700204, lng: 126.23253354199987 },
  "Pahamotang": { lat: 6.939772162371365, lng: 126.23350929582662 },
  "Poblacion": { lat: 6.951239775433317, lng: 126.21890533431073 },
  "Punta Gemelina": { lat: 6.921694133593763, lng: 126.17951261078092 },
  "RRMCE Special Education": { lat: 6.956553841731896, lng: 126.2197003022779 },
  "SP Mati": { lat: 6.945909678699499, lng: 126.258215272688 },
  "Sainz Barangay Hall": { lat: 6.9681433509054935, lng: 126.219787859428 },
  "Santo Niño": { lat: 6.956322536508887, lng: 126.21580764311675 },
  "Sibala Village": { lat: 6.9526018918465455, lng: 126.19650045862804 },
  "Upper Bliss": { lat: 6.959448691348524, lng: 126.22426318005752 },
  "Upper Salazar": { lat: 6.952899874127771, lng: 126.22225301819012 },
  "Upper Tagawisan": { lat: 6.953526341023231, lng: 126.18470546233168 },
  "Upper Capayas": { lat: 6.948699225561384, lng: 126.24102141263448 },
  "Upper Kapayas": { lat: 6.947068876595065, lng: 126.23938195235104 },
  "Banluton": { lat: 6.857699997577087, lng: 126.1811998834975 },
  "Anislag": { lat: 6.870478350356316, lng: 126.17392407901426 },
  "Bigue 1": { lat: 6.915623298960446, lng: 126.15826477590916 },
  "Bigue 2": { lat: 6.915697869078129, lng: 126.15865913822662 },
  "Binaguiohan": { lat: 6.906704527943692, lng: 126.05525838441747 },
  "Cabuaya": { lat: 6.562256258041786, lng: 126.19458227838837 },
  "Campo 1": { lat: 7.13537077746307, lng: 126.17074317253571 },
  "Casinihan": { lat: 7.209062233858059, lng: 126.16267258452024 },
  "Crossing Libudon": { lat: 6.943463773503817, lng: 126.13403781800325 },
  "Danao Proper": { lat: 6.919471717865336, lng: 126.12747602903615 },
  "Dawan Proper": { lat: 6.908572448245729, lng: 126.14863654522142 },
  "Hagdan": { lat: 6.726518310062885, lng: 126.10437788300783 },
  "Kawayan": { lat: 6.877773030067236, lng: 126.087459431732 },
  "Lanca": { lat: 6.330616387257067, lng: 126.19265918160305 },
  "Lapasan": { lat: 6.619146137658849, lng: 126.22365621155002 },
  "Libudon": { lat: 6.945547750806331, lng: 126.13731360874007 },
  "Libudon Proper": { lat: 6.945547750806331, lng: 126.13731360874007 },
  "Licop Sainz": { lat: 7.032948079019263, lng: 126.19996557616597 },
  "Luban": { lat: 6.441131756854258, lng: 126.20355269348592 },
  "Macambol": { lat: 6.782678789585983, lng: 126.20739693983212 },
  "Macambol Proper": { lat: 6.782678789585983, lng: 126.20739693983212 },
  "Magum": { lat: 6.799179154115134, lng: 126.21886172423545 },
  "Mainas Culian Proper": { lat: 6.98331866180113, lng: 126.16328380673329 },
  "Mamacao": { lat: 6.884941810242438, lng: 126.11965201155016 },
  "Mamali Proper": { lat: 6.877538349396746, lng: 126.1421560217173 },
  "Provincial Jail": { lat: 6.97536023216409, lng: 126.22791145677667 },
  "Pulang Lupa": { lat: 7.028811079915534, lng: 126.33130510258985 },
  "San Pedro": { lat: 7.003600716626101, lng: 126.2926069478012 },
  "Sanghay": { lat: 6.998844765865373, lng: 126.13752003372359 },
  "Sanghay Proper": { lat: 6.998844765865373, lng: 126.13752003372359 },
  "Silad": { lat: 6.976851965839742, lng: 126.14068568497267 },
  "Subay 1": { lat: 6.970977425295154, lng: 126.13173601972568 },
  "Subay 2": { lat: 6.964529674413791, lng: 126.12639509062393 },
  "Tagamot": { lat: 6.891201451476322, lng: 126.13832376978985 },
  "Tagbobolo": { lat: 6.9587742895308144, lng: 126.2185542586283 },
  "Tagdodo": { lat: 6.869493325844021, lng: 126.1752540260879 },
  "Taguibo Proper": { lat: 7.046057748511879, lng: 126.21382281082215 },
  "Taguikan": { lat: 7.0508279429481755, lng: 126.19768664153777 },
  "Tawas": { lat: 7.136853344322843, lng: 126.1921934775864 },
  "Wagon": { lat: 6.804556767046469, lng: 126.33397120781629 },
  "Waywayan": { lat: 7.007899738650884, lng: 126.28709806553252 },
  "Bangkal": { lat: 6.859431247663859, lng: 126.3262093681117 },
  "Bangonay": { lat: 6.8935773467749994, lng: 126.29961381052105 },
  "Batiano": { lat: 6.819036840269648, lng: 126.29483831629884 },
  "Binangga": { lat: 6.816924230629025, lng: 126.29723133758631 },
  "Blue Bless": { lat: 6.875386071774068, lng: 126.28761409354858 },
  "Bobon Proper": { lat: 6.866285055443491, lng: 126.32417974159017 },
  "Brgy. Site Mayo": { lat: 7.005228719396759, lng: 126.3347554935499 },
  "Bugakan": { lat: 7.0230903016013135, lng: 126.35089558028164 },
  "Bunaan": { lat: 6.9820835326023065, lng: 126.29516117083767 },
  "Buso Proper": { lat: 7.008793277000533, lng: 126.23753360794561 },
  "Butuasan": { lat: 6.953929591513201, lng: 126.29599360465963 },
  "Caguisocan": { lat: 6.956742964787834, lng: 126.3033106201683 },
  "Calaparan": { lat: 6.88414720551461, lng: 126.27993432314108 },
  "Canipa": { lat: 6.883082055562907, lng: 126.28433314591003 },
  "Cogon Bobon": { lat: 6.862605332574333, lng: 126.31631180095539 },
  "Coprasan": { lat: 6.858294881752086, lng: 126.34148766990475 },
  "Crossing Ompao": { lat: 7.0245383988933625, lng: 126.35426291410529 },
  "DMM": { lat: 6.959857320492314, lng: 126.20217671872044 },
  "DMM Centro": { lat: 6.959697573792188, lng: 126.2021338033766 },
  "Don Enrique Lopez Brgy. Site": { lat: 6.987353785935725, lng: 126.30788974183154 },
  "Don Salvador": { lat: 6.993903794703569, lng: 126.30142450294146 },
  "Lawigan": { lat: 6.8223500111449695, lng: 126.32278459992166 },
  "Ligarang": { lat: 6.8272422711141, lng: 126.33628100332366 },
  "Magkaliwag": { lat: 6.548100405513018, lng: 126.12509697249017 },
  "Manguihay": { lat: 6.890543496860961, lng: 126.27639577638787 },
  "Marfori": { lat: 6.9643571834271185, lng: 126.29681006339187 },
  "Masao": { lat: 6.866681381210761, lng: 126.29929125394133 },
  "Masao-Cogon": { lat: 6.861156518509962, lng: 126.30532838965992 },
  "Panombon": { lat: 6.973450841436723, lng: 126.30788087767554 },
  "Pising": { lat: 7.059183915228254, lng: 126.40311185822982 },
  "Cabagayan": { lat: 7.02605553712955, lng: 126.40707719830219 },
  "Sta. Cruz": { lat: 6.922132077129784, lng: 125.41283716537995 },
  "Tagabakid": { lat: 7.015889069826012, lng: 126.3554992023115 },
  "Tagabakid Proper": { lat: 7.015889069826012, lng: 126.3554992023115 },
  "Tagbinonga": { lat: 7.067023056831757, lng: 126.2281038182899 },
  "Tagbinonga Proper": { lat: 7.067023056831757, lng: 126.2281038182899 },
  "Taganilao": { lat: 6.831563681512189, lng: 126.29112951130541 },
  "Tamisan Proper": { lat: 7.0097830755340675, lng: 126.34243206620322 },
  "Tambon": { lat: 7.022927607960793, lng: 126.28444286158901 },
  "Tamia": { lat: 6.9638073430722, lng: 126.28026348189671 },
  "Tamisan": { lat: 6.836050877208825, lng: 126.29434816657711 },
};

export const LOCATION_ALIASES: Record<string, string[]> = {
  "mcttc": ["Mati Centennial Transport Terminal Complex"],
  "mati centennial transport terminal complex": ["Mati Centennial Transport Terminal Complex"],
  "mati southbound terminal": ["Mati Southbound Terminal, Mati, Davao Oriental"],
  "mati north bound terminal": ["Mati North Bound Terminal, Mati, Davao Oriental"],
  "nha": ["NHA Mati, Davao Oriental"],
  "nha mati": ["NHA Mati, Davao Oriental"],
  "nasa": ["NASA Mati, Davao Oriental"],
  "barangay hall sainz": ["Sainz Barangay Hall"],
  "dahican elementary": ["Dahican Elementary School"],
  "punta gemelina": ["Punta Gemelina"],
  "nasa mati": ["NASA Mati, Davao Oriental"],
  "gsis mati": ["GSIS Mati, Davao Oriental"],
  "lto mati": ["LTO Mati, Davao Oriental"],
  "deped mati": ["DepEd Mati, Davao Oriental"],
  "dar mati": ["Department of Agrarian Reform, Mati, Davao Oriental"],
  "dopmc": ["Davao Oriental Provincial Medical Center, Mati, Davao Oriental"],
  "sp mati": ["Sangguniang Panlungsod, Mati, Davao Oriental"],
  "dmm": ["DMM Centro, Mati, Davao Oriental"],
  "dmm centro": ["DMM Centro, Mati, Davao Oriental"],
  "city of mati": ["City of Mati, Davao Oriental, Philippines"],
  "mati": ["Mati, Davao Oriental, Philippines"],
  "dahican": ["Dahican, Mati, Davao Oriental"],
  "dahican beach": ["Dahican Beach, Mati, Davao Oriental"],
  "matiao": ["Matiao, Mati, Davao Oriental"],
  "badas": ["Badas, Mati, Davao Oriental"],
  "pahamutang": ["Pahamutang, Mati, Davao Oriental"],
  "tagawisan": ["Tagawisan, Mati, Davao Oriental"],
  "bilawan": ["Bilawan, Mati, Davao Oriental"],
  "sudlon": ["Sudlon, Mati, Davao Oriental"],
  "chan village": ["Chan Village, Mati, Davao Oriental"],
  "lemente village": ["Lemente Village, Mati, Davao Oriental"],
  "mapantad": ["Mapantad, Mati, Davao Oriental"],
  "magassay": ["Magassay, Mati, Davao Oriental"],
  "echavia": ["Echavia, Mati, Davao Oriental"],
  "daticor": ["Daticor, Mati, Davao Oriental"],
  "daticor crossing": ["Daticor Crossing, Mati, Davao Oriental"],
  "madang public market": ["Madang Public Market, Mati, Davao Oriental"],
  "clergy": ["Clergy, Mati, Davao Oriental"],
  "capitol hill": ["Capitol Hill, Mati, Davao Oriental"],
  "matiao school": ["Matiao School, Mati, Davao Oriental"],
  "lopez subdivision": ["Lopez Subdivision, Mati, Davao Oriental"],
  "sibala village": ["Sibala Village, Mati, Davao Oriental"],
  "interco drive": ["Interco Drive, Mati, Davao Oriental"],
  "dosu": ["Davao Oriental State University, Mati, Davao Oriental"],
  "davao oriental state university": ["Davao Oriental State University, Mati, Davao Oriental"],
  "martinez subdivision": ["Martinez Subdivision, Mati, Davao Oriental"],
  "matium": ["Matium, Mati, Davao Oriental"],
  "badas elementary school": ["Badas Elementary School, Badas, Mati, Davao Oriental"],
  "iris beach": ["Iris Beach, Mati, Davao Oriental"],
  "basu elementary school": ["Basu Elementary School, Mati, Davao Oriental"],
  "guinogano": ["Guinogano, Mati, Davao Oriental"],
  "interco santo niño": ["Interco Santo Niño, Mati, Davao Oriental"],
  "upper capayas": ["Upper Capayas, Mati, Davao Oriental"],
  "upper tagawisan": ["Upper Tagawisan, Mati, Davao Oriental"],
  "camansi": ["Camansi, Mati, Davao Oriental"],
  "dahican elementary school": ["Dahican Elementary School, Dahican, Mati, Davao Oriental"],
  "old barangay site": ["Old Barangay Site, Dahican, Mati, Davao Oriental"],
  "rrm": ["RRM/CE Special Education, Mati, Davao Oriental"],
  "rrm/ce special education": ["RRM/CE Special Education, Mati, Davao Oriental"],
  "santo niño": ["Santo Niño, Mati, Davao Oriental"],
  "lower bliss": ["Lower Bliss, Mati, Davao Oriental"],
  "lower salazar": ["Lower Salazar, Mati, Davao Oriental"],
  "upper salazar": ["Upper Salazar, Mati, Davao Oriental"],
  "limaco": ["Limaco, Mati, Davao Oriental"],
  "sainz barangay hall": ["Sainz Barangay Hall, Mati, Davao Oriental"],
  "upper bliss": ["Upper Bliss, Mati, Davao Oriental"],
  "tagbobo": ["Tagbobo, Mati, Davao Oriental"],
  "provincial jail": ["Provincial Jail, Mati, Davao Oriental"],
  "kawayan": ["Kawayan, Mati, Davao Oriental"],
  "campo 1": ["Campo 1, Mati, Davao Oriental"],
  "anislag": ["Anislag, Mati, Davao Oriental"],
  "binaguiohan": ["Binaguiohan, Mati, Davao Oriental"],
  "licop sainz": ["Licop Sainz, Mati, Davao Oriental"],
  "tawas": ["Tawas, Mati, Davao Oriental"],
  "taguibo proper": ["Taguibo Proper, Mati, Davao Oriental"],
  "pulang lupa": ["Pulang Lupa, Mati, Davao Oriental"],
  "hagdan": ["Hagdan, Mati, Davao Oriental"],
  "waywavan": ["Waywavan, Mati, Davao Oriental"],
  "taguikan": ["Taguikan, Mati, Davao Oriental"],
  "mainas culian proper": ["Mainas Culian Proper, Mati, Davao Oriental"],
  "crossing libudon": ["Crossing Libudon, Mati, Davao Oriental"],
  "bigue 1": ["Bigue 1, Mati, Davao Oriental"],
  "bigue 2": ["Bigue 2, Mati, Davao Oriental"],
  "mamacoa": ["Mamacoa, Mati, Davao Oriental"],
  "libudon proper": ["Libudon Proper, Mati, Davao Oriental"],
  "danao proper": ["Danao Proper, Mati, Davao Oriental"],
  "sanghay proper": ["Sanghay Proper, Mati, Davao Oriental"],
  "dawan proper": ["Dawan Proper, Mati, Davao Oriental"],
  "san pedro": ["San Pedro, Mati, Davao Oriental"],
  "tagamot": ["Tagamot, Mati, Davao Oriental"],
  "lapasan": ["Lapasan, Mati, Davao Oriental"],
  "subay 1": ["Subay 1, Mati, Davao Oriental"],
  "subay 2": ["Subay 2, Mati, Davao Oriental"],
  "mamali proper": ["Mamali Proper, Mati, Davao Oriental"],
  "tagdodo": ["Tagdodo, Mati, Davao Oriental"],
  "silad": ["Silad, Mati, Davao Oriental"],
  "banluton": ["Banluton, Mati, Davao Oriental"],
  "macambol proper": ["Macambol Proper, Mati, Davao Oriental"],
  "casinihan": ["Casinihan, Mati, Davao Oriental"],
  "wagon": ["Wagon, Mati, Davao Oriental"],
  "magum": ["Magum, Mati, Davao Oriental"],
  "lanca": ["Lanca, Mati, Davao Oriental"],
  "luban": ["Luban, Mati, Davao Oriental"],
  "cabuaya": ["Cabuaya, Mati, Davao Oriental"],
  "butuasan": ["Butuasan, Mati, Davao Oriental"],
  "manguhay": ["Manguhay, Mati, Davao Oriental"],
  "blue bless": ["Blue Bless, Mati, Davao Oriental"],
  "banganay": ["Banganay, Mati, Davao Oriental"],
  "masao": ["Masao, Mati, Davao Oriental"],
  "bobon proper": ["Bobon Proper, Mati, Davao Oriental"],
  "masao-cogon": ["Masao-Cogon, Mati, Davao Oriental"],
  "cogon bobon": ["Cogon Bobon, Mati, Davao Oriental"],
  "tamisan proper": ["Tamisan Proper, Mati, Davao Oriental"],
  "taganilao": ["Taganilao, Mati, Davao Oriental"],
  "binangga": ["Binangga, Mati, Davao Oriental"],
  "batiano": ["Batiano, Mati, Davao Oriental"],
  "magkaliwag": ["Magkaliwag, Mati, Davao Oriental"],
  "lawigan": ["Lawigan, Mati, Davao Oriental"],
  "lawigan proper": ["Lawigan Proper, Mati, Davao Oriental"],
  "coprasan": ["Coprasan, Mati, Davao Oriental"],
  "caguisocan": ["Caguisocan, Mati, Davao Oriental"],
  "tamia": ["Tamia, Mati, Davao Oriental"],
  "buso proper": ["Buso Proper, Mati, Davao Oriental"],
  "bangkai": ["Bangkai, Mati, Davao Oriental"],
  "pising": ["Pising, Mati, Davao Oriental"],
  "tagbinonga proper": ["Tagbinonga Proper, Mati, Davao Oriental"],
  "marfori": ["Marfori, Mati, Davao Oriental"],
  "calaparan": ["Calaparan, Mati, Davao Oriental"],
  "ligadan": ["Ligadan, Mati, Davao Oriental"],
  "panombon": ["Panombon, Mati, Davao Oriental"],
  "don enrique lopez brgy. site": ["Don Enrique Lopez Brgy. Site, Mati, Davao Oriental"],
  "canipa": ["Canipa, Mati, Davao Oriental"],
  "tambon": ["Tambon, Mati, Davao Oriental"],
  "don salvador lopez proper": ["Don Salvador Lopez Proper, Mati, Davao Oriental"],
  "bunaan": ["Bunaan, Mati, Davao Oriental"],
  "ligaran": ["Ligaran, Mati, Davao Oriental"],
  "sta. cruz": ["Sta. Cruz, Mati, Davao Oriental"],
  "brgy. site mayo": ["Brgy. Site Mayo, Mati, Davao Oriental"],
  "slide": ["Slide, Mati, Davao Oriental"],
  "tagabakid proper": ["Tagabakid Proper, Mati, Davao Oriental"],
  "bugakan": ["Bugakan, Mati, Davao Oriental"],
  "crossing ompao": ["Crossing Ompao, Mati, Davao Oriental"],
};

const ALL_TARIFF_LOCATIONS = Array.from(
  new Set(
    tariffData.fare_matrix.flatMap((item: any) => [
      item.from,
      ...item.routes.flatMap((route: any) => route.to.split(",").map((value: string) => value.trim())),
    ])
  )
);

const LOCAL_AREA_BOUNDARIES: Array<{
  keywords: string[];
  spec: BoundarySpec;
}> = [
  {
    keywords: ["dahican", "iris beach"],
    spec: {
      name: "Dahican",
      center: { lat: 6.989, lng: 126.311 },
      radiusMeters: 2600,
      fillColor: "#0ea5e9",
      strokeColor: "#0284c7",
    },
  },
  {
    keywords: ["matiao"],
    spec: {
      name: "Matiao",
      center: { lat: 6.957, lng: 126.255 },
      radiusMeters: 2400,
      fillColor: "#10b981",
      strokeColor: "#059669",
    },
  },
  {
    keywords: ["badas"],
    spec: {
      name: "Badas",
      center: { lat: 6.915, lng: 126.205 },
      radiusMeters: 2400,
      fillColor: "#f59e0b",
      strokeColor: "#d97706",
    },
  },
  {
    keywords: [
      "city of mati",
      "mati centennial transport terminal complex",
      "mcttc",
      "mati southbound terminal",
      "mati north bound terminal",
      "nha",
      "nasa",
      "gsis",
      "lto",
      "deped",
      "sp mati",
      "dopmc",
      "dmm",
      "dmm centro",
      "mati",
    ],
    spec: {
      name: "Center Mati",
      center: { lat: 6.958, lng: 126.216 },
      radiusMeters: 2300,
      fillColor: "#8b5cf6",
      strokeColor: "#7c3aed",
    },
  },
];

let leafletPromise: Promise<any> | null = null;

export function loadLeaflet(): Promise<any> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Leaflet can only load in the browser"));
  }

  const win = window as any;
  if (win.L) return Promise.resolve(win.L);
  if (leafletPromise) return leafletPromise;

  leafletPromise = new Promise((resolve, reject) => {
    // Load CSS first
    const existingCss = document.getElementById("leaflet-css") as HTMLLinkElement | null;
    if (!existingCss) {
      const css = document.createElement("link");
      css.id = "leaflet-css";
      css.rel = "stylesheet";
      css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(css);
    }

    const existingScript = document.getElementById("leaflet-js") as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(win.L));
      existingScript.addEventListener("error", () => reject(new Error("Failed to load Leaflet")));
      return;
    }

    const script = document.createElement("script");
    script.id = "leaflet-js";
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => resolve(win.L);
    script.onerror = () => reject(new Error("Failed to load Leaflet"));
    document.body.appendChild(script);
  });

  return leafletPromise;
}

export function parseCoordinates(input: string): Coordinates | null {
  const match = input.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  return { lat: Number(match[1]), lng: Number(match[2]) };
}

export function formatCoordinates(coords: Coordinates): string {
  return `${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
}

function includesAny(normalizedLocation: string, keywords: string[]): boolean {
  return keywords.some((keyword) => normalizedLocation.includes(keyword));
}

export function getLocalAreaBoundary(location: string): BoundarySpec | null {
  const normalized = normalizeLocation(location);
  if (!normalized) return null;

  if (includesAny(normalized, ["dahican", "iris beach"])) {
    return LOCAL_AREA_BOUNDARIES[0].spec;
  }
  if (includesAny(normalized, ["matiao"])) {
    return LOCAL_AREA_BOUNDARIES[1].spec;
  }
  if (includesAny(normalized, ["badas"])) {
    return LOCAL_AREA_BOUNDARIES[2].spec;
  }

  const centerMatiIndicators = [
    "city of mati",
    "mati centennial transport terminal complex",
    "mcttc",
    "mati southbound terminal",
    "mati north bound terminal",
    "nha",
    "nasa",
    "gsis",
    "lto",
    "deped",
    "sp mati",
    "dopmc",
    "dmm centro",
    "dmm",
  ];
  if (includesAny(normalized, centerMatiIndicators)) {
    return LOCAL_AREA_BOUNDARIES[3].spec;
  }

  return null;
}

function normalizeLocation(location: string): string {
  return location.toLowerCase().trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, " ").replace(/\s+/g, " ");
}

function getGeocodeCandidates(query: string): string[] {
  const normalized = normalizeLocation(query);
  const candidates = new Set<string>();

  candidates.add(query.trim());

  const aliases = LOCATION_ALIASES[normalized];
  aliases?.forEach((alias) => candidates.add(alias));

  const exactTariffMatch = ALL_TARIFF_LOCATIONS.find((location) => normalizeLocation(location) === normalized);
  if (exactTariffMatch) {
    candidates.add(exactTariffMatch);
  }

  if (!/mati|davao|philippines/i.test(query)) {
    candidates.add(`${query}, Mati, Davao Oriental, Philippines`);
    candidates.add(`${query}, Mati City, Davao Oriental, Philippines`);
    candidates.add(`${query}, Davao Oriental, Philippines`);
  }

  candidates.add(`${query}, Philippines`);
  return Array.from(candidates);
}

async function fetchNominatimSearch(query: string): Promise<Coordinates | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("q", query);
  url.searchParams.set("countrycodes", "ph");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", "en");

  const response = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return null;

  const results = await response.json();
  if (!Array.isArray(results) || results.length === 0) return null;

  const queryTokens = normalizeLocation(query).split(" ").filter((token) => token.length > 2);
  const scored = results
    .map((result: any) => {
      const displayName = normalizeLocation(String(result.display_name || ""));
      let score = Number(result.importance || 0);
      if (displayName.includes(normalizeLocation(query))) score += 5;
      for (const token of queryTokens) {
        if (displayName.includes(token)) score += 1;
      }
      if (/mati/.test(displayName)) score += 0.5;
      return { result, score };
    })
    .sort((left: any, right: any) => right.score - left.score);

  const best = scored[0]?.result;
  if (!best?.lat || !best?.lon) return null;
  return { lat: Number(best.lat), lng: Number(best.lon) };
}

export async function geocodeLocation(query: string): Promise<Coordinates | null> {
  const parsed = parseCoordinates(query);
  if (parsed) return parsed;
  if (!query.trim()) return null;

  // Check direct coordinate mappings first
  const directCoords = LOCATION_COORDINATES[query.trim()];
  if (directCoords) return directCoords;

  for (const candidate of getGeocodeCandidates(query)) {
    const coords = await fetchNominatimSearch(candidate).catch(() => null);
    if (coords) return coords;
  }

  if (!/mati|davao|philippines/i.test(query)) {
    return fetchNominatimSearch(`${query}, ${DEFAULT_REGION}`).catch(() => null);
  }

  return null;
}

export async function reverseGeocodeLocation(coords: Coordinates, retries: number = 3): Promise<string | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", String(coords.lat));
  url.searchParams.set("lon", String(coords.lng));
  url.searchParams.set("zoom", "18");
  url.searchParams.set("addressdetails", "1");

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await fetch(url.toString(), {
        headers: { 
          "Accept": "application/json",
          "User-Agent": "FairFare/1.0" 
        },
      });
      if (!response.ok) {
        if (attempt < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
          continue;
        }
        return null;
      }

      const data = await response.json();
      const address = data?.address || {};
      
      // Try to get the most specific address first
      const placeName = 
        address.amenity ||
        address.shop ||
        address.building ||
        address.road ||
        address.neighbourhood ||
        address.suburb ||
        address.village ||
        address.city ||
        address.town ||
        data?.name;
      
      if (placeName) return placeName;
      
      // Fallback to display_name (full address)
      if (data?.display_name) {
        // Take first meaningful part before first comma
        const parts = data.display_name.split(",");
        const firstPart = parts[0]?.trim();
        if (firstPart && firstPart.length > 3) {
          return firstPart;
        }
        return data.display_name;
      }
      
      return null;
    } catch (error) {
      console.error(`Reverse geocoding error (attempt ${attempt + 1}/${retries}):`, error);
      if (attempt < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
      }
    }
  }
  
  return null;
}

export async function getDrivingRoute(
  origin: Coordinates,
  destination: Coordinates
): Promise<{ path: Coordinates[]; distanceKm: number } | null> {
  const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) return null;

  const data = await response.json();
  const route = data?.routes?.[0];
  const coordinates = route?.geometry?.coordinates;
  if (!route || !Array.isArray(coordinates)) return null;

  return {
    distanceKm: Number(route.distance || 0) / 1000,
    path: coordinates.map(([lng, lat]: [number, number]) => ({ lat, lng })),
  };
}

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const earthRadiusKm = 6371;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const deltaLat = toRad(b.lat - a.lat);
  const deltaLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const value =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;

  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}
