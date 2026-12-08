export type FishTaxon = {
  taxon_id: string
  common_name: string
  scientific_name: string
  family: string | null
  genus: string | null
  description: string | null
  created_at: Date
}

// Merged fish taxon data with Map indices preserved
export const FishTaxa: Map<number, FishTaxon> = new Map([
  [0, {
    taxon_id: "f656f38b-bdd1-4f3c-865b-1d3853051b0c",
    common_name: "Chinook Salmon",
    scientific_name: "Oncorhynchus tshawytscha",
    family: 'Salmonidae',
    genus: 'Oncorhynchus',
    description: 'The Chinook salmon (Oncorhynchus tshawytscha) is the largest and most valuable species of Pacific salmon. Its common name is derived from the Chinookan peoples. Other vernacular names for the species include king salmon, quinnat salmon, tsumen, spring salmon, blackmouth, and tyee salmon. The scientific species name is based on the Russian common name chavycha (чавыча).',
    created_at: new Date("2026-11-04 23:39:55.033842+00:00")
  }],
  [1, {
    taxon_id: "2605bc68-f08e-44da-a9fb-52c157cd7e61",
    common_name: "Coho Salmon",
    scientific_name: "Oncorhynchus kisutch",
    family: 'Salmonidae',
    genus: 'Oncorhynchus',
    description: 'The coho salmon (Oncorhynchus kisutch) is a species of anadromous fish in the salmon family and one of the six Pacific salmon species. Coho salmon are also known as silver salmon (or "silvers") and is often sold as medium red salmon.',
    created_at: new Date("2026-10-25 16:47:25.959984+00:00")
  }],
  [2, {
    taxon_id: "466e75be-be35-41c0-9338-bd760cc4e13f",
    common_name: "Rainbow Trout / Steelhead",
    scientific_name: "Oncorhynchus mykiss",
    family: 'Salmonidae',
    genus: 'Oncorhynchus',
    description: 'The rainbow trout (Oncorhynchus mykiss) is a species of trout native to cold-water tributaries of the Pacific Ocean in North America and Asia. The steelhead (sometimes called steelhead trout) is an anadromous (sea-run) form of the coastal rainbow trout (O. m. irideus) or Columbia River redband trout (O. m. gairdneri) that usually returns to freshwater to spawn after living two to three years in the ocean.',
    created_at: new Date("2026-10-25 16:47:26.027465+00:00")
  }],
  [3, {
    taxon_id: "66a37a49-da94-4f0c-964c-b3626e397267",
    common_name: "Brown Trout",
    scientific_name: "Salmo trutta",
    family: 'Salmonidae',
    genus: 'Salmo',
    description: "The brown trout (Salmo trutta) is a species of carnivorous ray-finned fish and the most widely distributed species of the salmonid genus Salmo, endemic to most of Europe, West Asia and parts of North Africa, and has been widely introduced globally as a game fish, even becoming one of the world's worst invasive species outside of its native range.",
    created_at: new Date("2026-10-25 16:47:26.051487+00:00")
  }],
  [4, {
    taxon_id: "9431db05-18d5-466f-971f-1f483a81cb9c",
    common_name: "Brook Trout",
    scientific_name: "Salvelinus fontinalis",
    family: 'Salmonidae',
    genus: 'Salvelinus',
    description: 'The brook trout (Salvelinus fontinalis) is a species of freshwater fish in the char genus Salvelinus of the salmon family Salmonidae native to Eastern North America in the United States and Canada. the brook trout is characterized by its distinctive olive-green body with yellow and blue-rimmed red spots, white and black edged orange fins, and dorsal vermiculation.',
    created_at: new Date("2026-10-25 16:47:26.075156+00:00")
  }],
  [5, {
    taxon_id: "a1bae647-55ba-4be8-8611-fa950d6f5b4d",
    common_name: "Lake Trout",
    scientific_name: "Salvelinus namaycush",
    family: 'Salmonidae',
    genus: 'Salvelinus',
    description: 'The lake trout (Salvelinus namaycush) is a freshwater char living mainly in lakes in Northern North America. Other names for it include mackinaw, namaycush, lake char (or charr), touladi, togue, laker, and grey trout.',
    created_at: new Date("2026-10-25 16:47:26.099509+00:00")
  }],
  [6, {
    taxon_id: "69f3c7db-90a1-4137-8411-2b91ddbbe358",
    common_name: "Lake Whitefish",
    scientific_name: "Coregonus clupeaformis",
    family: 'Salmonidae',
    genus: 'Coregonus',
    description: 'The lake whitefish (Coregonus clupeaformis) is a species of freshwater whitefish from North America. Lake whitefish are found throughout much of Canada and parts of the northern United States, including all of the Great Lakes. The lake whitefish is sometimes referred to as a "humpback" fish due because of its small head size in relation to the length of the body.',
    created_at: new Date("2026-10-25 16:47:26.120097+00:00")
  }],
  [7, {
    taxon_id: "b17616f3-0dbf-4864-a572-4ae2b4e874dc",
    common_name: "Walleye",
    scientific_name: "Sander vitreus",
    family: 'Percidae',
    genus: 'Sander',
    description: 'The walleye (Sander vitreus, synonym Stizostedion vitreum), also called the walleyed pike,[3] yellow pike, yellow pikeperch or yellow pickerel, is a freshwater perciform fish native to most of Canada and to the Northern United States. It is a North American close relative of the European zander, also known as the pikeperch.',
    created_at: new Date("2026-10-25 16:47:26.144108+00:00")
  }],
  [8, {
    taxon_id: "bf95b19b-58b4-4130-8935-dcd37ed4b1e0",
    common_name: "Yellow Perch",
    scientific_name: "Perca flavescens",
    family: 'Percidae',
    genus: 'Perca',
    description: 'The yellow perch (Perca flavescens), commonly referred to as perch, striped perch, American perch or preacher is a freshwater ray-finned fish from the perch family Percidae, native to much of central North America, particularly the Great Lakes–St. Lawrence River basin and the Upper Mississippi River catchment (which connects to the former via canals). It was first described in 1814 by Samuel Latham Mitchill from New York, and is closely related and morphologically similar to the European perch (Perca fluviatilis), and is sometimes considered a subspecies of its European counterpart.',
    created_at: new Date("2026-10-25 16:47:26.16717+00:00")
  }],
  [9, {
    taxon_id: "8ba7663e-417d-4fd6-b5bc-e121fbb5b78c",
    common_name: "Northern Pike",
    scientific_name: "Esox lucius",
    family: 'Esocidae',
    genus: 'Esox',
    description: 'The northern pike (Esox lucius), also known as jack, northern or simply pike, is a species of carnivorous fish of the genus Esox (pikes). It is commonly found in fresh waters of the Northern Hemisphere (i.e. it has a holarctic distribution).',
    created_at: new Date("2026-10-25 16:47:26.191183+00:00")
  }],
  [10, {
    taxon_id: "02ef7cac-b14f-4f7c-9cc6-cbdcd7a9c622",
    common_name: "Muskellunge (muskie)",
    scientific_name: "Esox masquinongy",
    family: 'Esocidae',
    genus: 'Esox',
    description: 'The muskellunge (Esox masquinongy), often shortened to muskie, musky, ski, or lunge, is a species of large freshwater predatory fish native to North America. It is the largest member of the pike family, Esocidae.',
    created_at: new Date("2026-10-25 16:47:26.215174+00:00")
  }],
  [11, {
    taxon_id: "58865192-bb59-4df3-9500-9e32e6e2b9d6",
    common_name: "Largemouth Bass",
    scientific_name: "Micropterus salmoides",
    family: 'Centrarchidae',
    genus: 'Micropterus',
    description: 'The largemouth bass (Micropterus nigricans) is a carnivorous, freshwater, ray-finned fish in the Centrarchidae (sunfish) family, native to the eastern and central United States, southeastern Canada and northern Mexico.',
    created_at: new Date("2026-10-25 16:47:26.239355+00:00")
  }],
  [12, {
    taxon_id: "fb505eb4-2898-4bc8-933c-102f650404f9",
    common_name: "Smallmouth Bass",
    scientific_name: "Micropterus dolomieu",
    family: 'Centrarchidae',
    genus: 'Micropterus',
    description: 'The smallmouth bass (Micropterus dolomieu) is a species of freshwater fish in the sunfish family (Centrarchidae) of the order Centrarchiformes. It is the type species of its genus Micropterus (black basses), and is a popular game fish sought by anglers throughout the temperate zones of North America, and has been spread by stocking —as well as illegal introductions—to many cool-water tributaries and lakes in Canada and more so introduced in the United States.',
    created_at: new Date("2026-10-25 16:47:26.263218+00:00")
  }],
  [13, {
    taxon_id: "f41d1f38-cbf6-4237-a1e7-a1a6aedfaae5",
    common_name: "Bluegill",
    scientific_name: "Lepomis macrochirus",
    family: 'Centrarchidae',
    genus: 'Lepomis',
    description: 'The bluegill (Lepomis macrochirus), sometimes referred to as "bream", "brim", "sunny", or, in Texas, "copper nose", is a species of North American freshwater fish, native to and commonly found in streams, rivers, lakes, ponds and wetlands east of the Rocky Mountains. It is from the family Centrarchidae (sunfishes, crappies and black basses) in the order Centrarchiformes.',
    created_at: new Date("2026-10-25 16:47:26.287189+00:00")
  }],
  [14, {
    taxon_id: "95319bd4-0168-46ec-9bc5-73f06296efbd",
    common_name: "Pumpkinseed",
    scientific_name: "Lepomis gibbosus",
    family: 'Centrarchidae',
    genus: 'Lepomis',
    description: 'The pumpkinseed (Lepomis gibbosus), also referred to as sun perch, pond perch, common sunfish, punkie, sunfish, sunny, and kivver, is a small to medium–sized freshwater fish of the genus Lepomis (true sunfishes), from the sunfish family (Centrarchidae) in the order Centrarchiformes. It is endemic to eastern North America.',
    created_at: new Date("2026-10-25 16:47:26.311113+00:00")
  }],
  [15, {
    taxon_id: "ddc37442-0fc0-49bf-9629-8acf088013e8",
    common_name: "Black Crappie",
    scientific_name: "Pomoxis nigromaculatus",
    family: 'Centrarchidae',
    genus: 'Pomoxis',
    description: 'The black crappie (Pomoxis nigromaculatus) is a freshwater fish in the sunfish family (Centrarchidae). It is endemic to North America, one of the two types of crappies. It is very similar to the white crappie (P. annularis) in size, shape, and habits, except that it is darker, with a pattern of black spots.',
    created_at: new Date("2026-10-25 16:47:26.335152+00:00")
  }],
  [16, {
    taxon_id: "4243e466-0376-428e-8c77-21a0b0f1a5c7",
    common_name: "Rock Bass",
    scientific_name: "Ambloplites rupestris",
    family: 'Centrarchidae',
    genus: 'Ambloplites',
    description: 'The rock bass (Ambloplites rupestris), also known as the rock perch, goggle-eye, red eye, and black perch, is a freshwater fish native to east-central North America. This red-eyed fish is a species of freshwater fish in the sunfish family (Centrarchidae) of order Centrarchiformes and can be distinguished from other similar species by the six spines in the anal fin (other sunfish have only three anal fin spines).',
    created_at: new Date("2026-10-25 16:47:26.359209+00:00")
  }],
  [17, {
    taxon_id: "308db579-78d3-4f9e-b9d0-b27e731d3ccb",
    common_name: "Channel Catfish",
    scientific_name: "Ictalurus punctatus",
    family: 'Ictaluridae',
    genus: 'Ictalurus',
    description: 'The channel catfish (Ictalurus punctatus), known informally as the "channel cat", is a species of catfish native to North America. They are North America\'s most abundant catfish species, and the official state fish of Kansas, Missouri, Nebraska and Tennessee. The channel catfish is the most fished species of catfish in the United States, with around 8 million anglers angling them per year.',
    created_at: new Date("2026-10-25 16:47:26.387318+00:00")
  }],
  [18, {
    taxon_id: "040093ac-8ddc-4dda-89e5-4e75c4db817d",
    common_name: "Lake Sturgeon",
    scientific_name: "Acipenser fulvescens",
    family: 'Acipenseridae',
    genus: 'Acipenser',
    description: 'The lake sturgeon (Huso fulvescens), also known as the rock sturgeon, is a North American temperate freshwater fish, one of 27 species of sturgeon. Like other sturgeons, this species is a bottom feeder and has a partly cartilaginous skeleton, an overall streamlined shape, and skin bearing rows of bony plates on the sides and back.',
    created_at: new Date("2026-10-25 16:47:26.411187+00:00")
  }],
  [19, {
    taxon_id: "21472b8d-b26a-4bb4-b6fc-0530443c42dd",
    common_name: "Common Carp",
    scientific_name: "Cyprinus carpio",
    family: 'Cyprinidae',
    genus: 'Cyprinus',
    description: "The common carp (Cyprinus carpio), also known as European carp, Eurasian carp, or simply carp, is a widespread freshwater fish of eutrophic waters in lakes and large rivers in Europe and Asia. The native wild populations are considered vulnerable to extinction by the International Union for Conservation of Nature (IUCN), but the species has also been domesticated and introduced (see aquaculture) into environments worldwide, and is often considered an invasive species, being included in the list of the world's 100 worst invasive species. It gives its name to the carp family, Cyprinidae.",
    created_at: new Date("2026-10-25 16:47:26.435214+00:00")
  }],
  [20, {
    taxon_id: "d2fc9ab7-4388-4633-9036-99fc71c2ca33",
    common_name: "Freshwater Drum (sheepshead)",
    scientific_name: "Aplodinotus grunniens",
    family: 'Sciaenidae',
    genus: 'Aplodinotus',
    description: 'The freshwater drum, Aplodinotus grunniens, is a fish endemic to North and Central America. It is the only species in the genus Aplodinotus,[3] and is a member of the family Sciaenidae. It is the only North American member of the group that inhabits freshwater for its entire life.',
    created_at: new Date("2026-10-25 16:47:26.459253+00:00")
  }],
  [21, {
    taxon_id: "15b642b8-36f6-4c70-a87b-b54acaaa4c5f",
    common_name: "Burbot (eelpout / lawyer)",
    scientific_name: "Lota lota",
    family: 'Lotidae',
    genus: 'Lota',
    description: 'The burbot (Lota lota), also known as bubbot, mariah, loche, cusk, freshwater cod, freshwater ling, freshwater cusk, the lawyer, coney-fish, lingcod, or eelpout, is a species of coldwater ray-finned fish native to the subarctic regions of the Northern Hemisphere. It is the only member of the genus Lota, and is the only freshwater species of the order Gadiformes. The species is closely related to marine fish such as the common ling and cusk, all of which belong to the family Lotidae (rocklings).',
    created_at: new Date("2026-10-25 16:47:26.483155+00:00")
  }]
])
