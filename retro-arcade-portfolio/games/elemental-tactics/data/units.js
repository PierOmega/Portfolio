// Unit definitions & tactical metadata for Elemental Tactics

const UNIT_DB = {
  unit_003: {
    id: "unit_003",
    name: "Terrox",
    title: "Stone Colossus",
    element: "earth",
    stars: 2,
    role: "tank",
    sprite: "assets/units/unit_003.png",
    lore: "Un colosso di pietra che non ha mai ceduto un passo in battaglia.",
    baseStats: { hp: 620, attack: 135, defense: 130, speed: 95 },
    moveRange: 3,
    attackRange: 1,
    burst: {
      name: "Muro di Roccia",
      description: "Diventa un bastione incrollabile (+45% DEF) e colpisce i nemici vicini.",
      type: "tank_bash",
      damageMultiplier: 1.5,
      gaugeCost: 40
    }
  },
  unit_004: {
    id: "unit_004",
    name: "Luminara",
    title: "Celestial Sovereign",
    element: "light",
    stars: 5,
    role: "support",
    sprite: "assets/units/unit_004.png",
    lore: "La benedizione di Luminara si dice possa cambiare il destino di interi regni.",
    baseStats: { hp: 460, attack: 160, defense: 90, speed: 185 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Luce Divina",
      description: "Potenzia l'intero party (+25% ATK) e scaglia luce sacra in area.",
      type: "support_nova",
      damageMultiplier: 1.85,
      gaugeCost: 55
    }
  },
  unit_009: {
    id: "unit_009",
    name: "Solace",
    title: "Wandering Cleric",
    element: "light",
    stars: 2,
    role: "healer",
    sprite: "assets/units/unit_009.png",
    lore: "Un monaco errante che cura i feriti con erbe sacre e preghiere.",
    baseStats: { hp: 410, attack: 120, defense: 80, speed: 155 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Grazia Sacra",
      description: "Cura tutti gli alleati e purifica ogni stato negativo.",
      type: "party_heal",
      damageMultiplier: 1.4,
      gaugeCost: 40
    }
  },
  unit_011: {
    id: "unit_011",
    name: "Cindra",
    title: "Ember Dancer",
    element: "fire",
    stars: 4,
    role: "debuffer",
    sprite: "assets/units/unit_011.png",
    lore: "Una danzatrice del fuoco che affascina i nemici prima di bruciarli.",
    baseStats: { hp: 430, attack: 175, defense: 70, speed: 195 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Danza della Brace",
      description: "Infligge danno igneo potente, brucia e riduce l'attacco nemico.",
      type: "debuff_strike",
      status: "burn",
      damageMultiplier: 1.9,
      gaugeCost: 50
    }
  },
  unit_015: {
    id: "unit_015",
    name: "Nima",
    title: "Harbor Apprentice",
    element: "water",
    stars: 1,
    role: "healer",
    sprite: "assets/units/unit_015.png",
    lore: "Sorella minore di Acquanis, apprendista guaritrice dei porti.",
    baseStats: { hp: 360, attack: 115, defense: 65, speed: 145 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Lieve Brezza Curativa",
      description: "Rigenera gli alleati feriti con una brezza marina curativa.",
      type: "party_heal",
      damageMultiplier: 1.25,
      gaugeCost: 35
    }
  },
  unit_019: {
    id: "unit_019",
    name: "Seren",
    title: "Temple Novice",
    element: "light",
    stars: 1,
    role: "debuffer",
    sprite: "assets/units/unit_019.png",
    lore: "Giovane novizia del tempio che incanala la luce accecante.",
    baseStats: { hp: 360, attack: 125, defense: 65, speed: 150 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Bagliore Accecante",
      description: "Acceca il bersaglio (-25% ATK) con un lampo di luce pura.",
      type: "debuff_strike",
      status: "blind",
      damageMultiplier: 1.5,
      gaugeCost: 35
    }
  },
  unit_022: {
    id: "unit_022",
    name: "Auren",
    title: "Radiant Vanguard",
    element: "light",
    stars: 3,
    role: "debuffer",
    sprite: "assets/units/unit_022.png",
    lore: "Imprigiona i nemici in fasci di luce pura rallentandone i movimenti.",
    baseStats: { hp: 440, attack: 148, defense: 85, speed: 175 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Catene di Luce",
      description: "Intrappola il nemico in catene luminose (-40 SPD) e infligge danni.",
      type: "debuff_strike",
      status: "slow",
      damageMultiplier: 1.75,
      gaugeCost: 45
    }
  },
  unit_028: {
    id: "unit_028",
    name: "Liora",
    title: "Sunlit Bard",
    element: "light",
    stars: 3,
    role: "support",
    sprite: "assets/units/unit_028.png",
    lore: "Cantastorie itinerante le cui parole risplendono di una luce che ispira.",
    baseStats: { hp: 430, attack: 138, defense: 85, speed: 180 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Benedizione Solare",
      description: "Cura leggermente il party e aumenta l'attacco di tutti gli alleati.",
      type: "support_nova",
      damageMultiplier: 1.55,
      gaugeCost: 45
    }
  },
  unit_031: {
    id: "unit_031",
    name: "Nyro",
    title: "Bone Mender",
    element: "dark",
    stars: 2,
    role: "healer",
    sprite: "assets/units/unit_031.png",
    lore: "Necromante scheletro che cura gli alleati drenando energia vitale.",
    baseStats: { hp: 380, attack: 128, defense: 70, speed: 145 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Piccola estrazione",
      description: "Drena energia dal nemico vicino per curare gli alleati.",
      type: "drain_heal",
      damageMultiplier: 1.5,
      gaugeCost: 40
    }
  },
  unit_035: {
    id: "unit_035",
    name: "Moss",
    title: "Forest Druid",
    element: "earth",
    stars: 2,
    role: "healer",
    sprite: "assets/units/unit_035.png",
    lore: "Druido silenzioso che dona la linfa vitale della foresta a chi ne ha bisogno.",
    baseStats: { hp: 440, attack: 122, defense: 88, speed: 135 },
    moveRange: 3,
    attackRange: 2,
    burst: {
      name: "Linfa Vitale",
      description: "Dona linfa vitale agli alleati, curandoli e rimuovendo stati alterati.",
      type: "party_heal",
      damageMultiplier: 1.35,
      gaugeCost: 40
    }
  },
  unit_037: {
    id: "unit_037",
    name: "Malachi",
    title: "Shadow Warlock",
    element: "dark",
    stars: 3,
    role: "support",
    sprite: "assets/units/unit_037.png",
    lore: "Stregone che scambia ombre per potere offensivo e difensivo.",
    baseStats: { hp: 430, attack: 145, defense: 85, speed: 175 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "AccresciOmbra",
      description: "Avvolge il party nell'ombra aumentando ATK e DEF e colpisce un bersaglio.",
      type: "support_nova",
      damageMultiplier: 1.7,
      gaugeCost: 50
    }
  },
  unit_039: {
    id: "unit_039",
    name: "Undros",
    title: "Abyssal Sentinel",
    element: "water",
    stars: 3,
    role: "tank",
    sprite: "assets/units/unit_039.png",
    lore: "Guardiano abissale che solleva muraglie d'acqua per proteggere la squadra.",
    baseStats: { hp: 600, attack: 142, defense: 125, speed: 110 },
    moveRange: 3,
    attackRange: 1,
    burst: {
      name: "Muraglia Marina",
      description: "Solleva una barriera marina (+40% DEF) e travolge i nemici adiacenti.",
      type: "tank_bash",
      damageMultiplier: 1.6,
      gaugeCost: 45
    }
  },
  unit_041: {
    id: "unit_041",
    name: "Naida",
    title: "Tide Spirit",
    element: "water",
    stars: 2,
    role: "debuffer",
    sprite: "assets/units/unit_041.png",
    lore: "Spirito acquatico che crea vortici capaci di disorientare i nemici.",
    baseStats: { hp: 390, attack: 140, defense: 72, speed: 175 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Vortice Confusionario",
      description: "Travolge un nemico con un vortice che ne riduce difesa e velocità.",
      type: "debuff_strike",
      status: "slow",
      damageMultiplier: 1.65,
      gaugeCost: 40
    }
  },
  unit_044: {
    id: "unit_044",
    name: "Asterina",
    title: "Starlight Mage",
    element: "water",
    stars: 2,
    role: "attacker",
    sprite: "assets/units/unit_044.png",
    lore: "Stella marina umanoide che scaglia piogge di stelle dalla sua bacchetta.",
    baseStats: { hp: 410, attack: 172, defense: 68, speed: 185 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Magia Stellare",
      description: "Lancia una raffica devastante di stelle marine ad alto impatto.",
      type: "power_strike",
      damageMultiplier: 2.05,
      gaugeCost: 45
    }
  },
  unit_048: {
    id: "unit_048",
    name: "Sylvareine",
    title: "Archspirit of Narm",
    element: "earth",
    stars: 5,
    role: "support",
    sprite: "assets/units/unit_048.png",
    lore: "Spirito dei boschi capace di piegare la natura stessa al proprio volere.",
    baseStats: { hp: 560, attack: 158, defense: 105, speed: 185 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Corona di Vigore",
      description: "Dona la benedizione dei boschi aumentando ATK e SPD di tutto il party.",
      type: "support_nova",
      damageMultiplier: 1.75,
      gaugeCost: 50
    }
  }
};

const ELEMENT_META = {
  fire: { label: "Fire", color: "#fb7185", badgeBg: "rgba(251, 113, 133, 0.2)", icon: "🔥", beats: "light" },
  water: { label: "Water", color: "#38bdf8", badgeBg: "rgba(56, 189, 248, 0.2)", icon: "💧", beats: "fire" },
  earth: { label: "Earth", color: "#a3e635", badgeBg: "rgba(163, 230, 53, 0.2)", icon: "🌿", beats: "water" },
  light: { label: "Light", color: "#fde047", badgeBg: "rgba(253, 224, 71, 0.2)", icon: "✨", beats: "dark" },
  dark: { label: "Dark", color: "#c084fc", badgeBg: "rgba(192, 132, 252, 0.2)", icon: "🌑", beats: "earth" }
};

const ELEMENT_COLORS = {
  fire: "#fb7185",
  water: "#38bdf8",
  earth: "#a3e635",
  light: "#fde047",
  dark: "#c084fc"
};

const ROLE_LABELS = {
  attacker: "Attacker",
  healer: "Healer",
  tank: "Tank",
  support: "Support",
  debuffer: "Debuffer"
};

const ROLE_ICONS = {
  attacker: "⚔️",
  healer: "💚",
  tank: "🛡️",
  support: "✨",
  debuffer: "🌀"
};
