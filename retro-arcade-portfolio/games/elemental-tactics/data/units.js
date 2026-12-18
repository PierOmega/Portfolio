// Unit definitions for Elemental Tactics

const UNIT_DB = {
  unit_003: {
    id: "unit_003",
    name: "Terrox",
    element: "earth",
    stars: 2,
    role: "tank",
    sprite: "assets/units/unit_003.png",
    baseStats: { hp: 2400, attack: 160, defense: 350, speed: 90 },
    moveRange: 3,
    attackRange: 1,
    burst: {
      name: "Muro di Roccia",
      description: "Si trasforma in un bastione, aumentando la sua difesa.",
      damageMultiplier: 1.4,
      gaugeCost: 40
    }
  },
  unit_004: {
    id: "unit_004",
    name: "Luminara",
    element: "light",
    stars: 5,
    role: "support",
    sprite: "assets/units/unit_004.png",
    baseStats: { hp: 1600, attack: 240, defense: 240, speed: 220 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Luce Divina",
      description: "Amplifica i poteri alleati e infligge danno sacro.",
      damageMultiplier: 2.8,
      gaugeCost: 55
    }
  },
  unit_009: {
    id: "unit_009",
    name: "Solace",
    element: "light",
    stars: 2,
    role: "healer",
    sprite: "assets/units/unit_009.png",
    baseStats: { hp: 1100, attack: 130, defense: 190, speed: 170 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Grazia Sacra",
      description: "Cura il party e rimuove uno stato alterato.",
      damageMultiplier: 1.0,
      gaugeCost: 40
    }
  },
  unit_011: {
    id: "unit_011",
    name: "Cindra",
    element: "fire",
    stars: 4,
    role: "debuffer",
    sprite: "assets/units/unit_011.png",
    baseStats: { hp: 1300, attack: 300, defense: 150, speed: 230 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Danza della Brace",
      description: "Riduce l'attacco nemico e infligge bruciatura.",
      damageMultiplier: 2.4,
      gaugeCost: 50
    }
  },
  unit_015: {
    id: "unit_015",
    name: "Nima",
    element: "water",
    stars: 1,
    role: "healer",
    sprite: "assets/units/unit_015.png",
    baseStats: { hp: 800, attack: 110, defense: 120, speed: 140 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Lieve Brezza Curativa",
      description: "Cura l'unità con i punti HP più bassi del party.",
      damageMultiplier: 1.0,
      gaugeCost: 35
    }
  },
  unit_019: {
    id: "unit_019",
    name: "Seren",
    element: "light",
    stars: 1,
    role: "debuffer",
    sprite: "assets/units/unit_019.png",
    baseStats: { hp: 750, attack: 130, defense: 120, speed: 150 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Bagliore Accecante",
      description: "Emette un bagliore che acceca temporaneamente il nemico.",
      damageMultiplier: 1.2,
      gaugeCost: 35
    }
  },
  unit_022: {
    id: "unit_022",
    name: "Auren",
    element: "light",
    stars: 3,
    role: "debuffer",
    sprite: "assets/units/unit_022.png",
    baseStats: { hp: 1200, attack: 190, defense: 170, speed: 190 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Catene di Luce",
      description: "Intrappola il nemico in catene luminose, riducendo la sua velocità.",
      damageMultiplier: 1.8,
      gaugeCost: 45
    }
  },
  unit_028: {
    id: "unit_028",
    name: "Liora",
    element: "light",
    stars: 3,
    role: "support",
    sprite: "assets/units/unit_028.png",
    baseStats: { hp: 1300, attack: 170, defense: 190, speed: 200 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Benedizione Solare",
      description: "Dona una leggera cura e potenzia l'attacco di tutto il party.",
      damageMultiplier: 1.5,
      gaugeCost: 45
    }
  },
  unit_031: {
    id: "unit_031",
    name: "Nyro",
    element: "dark",
    stars: 2,
    role: "healer",
    sprite: "assets/units/unit_031.png",
    baseStats: { hp: 800, attack: 110, defense: 120, speed: 140 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Piccola estrazione",
      description: "Avvolge il nemico nell'oscurità rubando energia vitale.",
      damageMultiplier: 1.1,
      gaugeCost: 40
    }
  },
  unit_035: {
    id: "unit_035",
    name: "Moss",
    element: "earth",
    stars: 2,
    role: "healer",
    sprite: "assets/units/unit_035.png",
    baseStats: { hp: 1200, attack: 110, defense: 170, speed: 130 },
    moveRange: 3,
    attackRange: 2,
    burst: {
      name: "Linfa Vitale",
      description: "Dona linfa vitale agli alleati, curandoli e rimuovendo il veleno.",
      damageMultiplier: 1.0,
      gaugeCost: 40
    }
  },
  unit_037: {
    id: "unit_037",
    name: "Malachi",
    element: "dark",
    stars: 3,
    role: "support",
    sprite: "assets/units/unit_037.png",
    baseStats: { hp: 1300, attack: 170, defense: 170, speed: 200 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "AccresciOmbra",
      description: "Cattura le ombre per aumentare attacco e difesa dei propri alleati.",
      damageMultiplier: 1.8,
      gaugeCost: 50
    }
  },
  unit_039: {
    id: "unit_039",
    name: "Undros",
    element: "water",
    stars: 3,
    role: "tank",
    sprite: "assets/units/unit_039.png",
    baseStats: { hp: 2200, attack: 180, defense: 340, speed: 110 },
    moveRange: 3,
    attackRange: 1,
    burst: {
      name: "Muraglia Marina",
      description: "Solleva una muraglia d'acqua che assorbe parte del danno in arrivo.",
      damageMultiplier: 1.5,
      gaugeCost: 50
    }
  },
  unit_041: {
    id: "unit_041",
    name: "Naida",
    element: "water",
    stars: 2,
    role: "debuffer",
    sprite: "assets/units/unit_041.png",
    baseStats: { hp: 950, attack: 170, defense: 140, speed: 180 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Vortice Confusionario",
      description: "Crea un vortice d'acqua che confonde il nemico.",
      damageMultiplier: 1.5,
      gaugeCost: 40
    }
  },
  unit_044: {
    id: "unit_044",
    name: "Asterina",
    element: "water",
    stars: 2,
    role: "attacker",
    sprite: "assets/units/unit_044.png",
    baseStats: { hp: 1000, attack: 200, defense: 120, speed: 160 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Magia Stellare",
      description: "Lancia una raffica di stelle marine dalla bacchetta.",
      damageMultiplier: 1.6,
      gaugeCost: 45
    }
  },
  unit_048: {
    id: "unit_048",
    name: "Sylvareine",
    element: "earth",
    stars: 5,
    role: "support",
    sprite: "assets/units/unit_048.png",
    baseStats: { hp: 1600, attack: 210, defense: 230, speed: 210 },
    moveRange: 4,
    attackRange: 2,
    burst: {
      name: "Corona di Vigore",
      description: "Dona la benedizione dei boschi che aumenta attacco e velocità di tutti gli alleati.",
      damageMultiplier: 1.4,
      gaugeCost: 50
    }
  }
};

const ELEMENT_COLORS = {
  fire: "#ff6b35",
  water: "#4ecdc4",
  earth: "#95a05a",
  light: "#ffd93d",
  dark: "#6c5ce7"
};

const ROLE_LABELS = {
  attacker: "Attacker",
  healer: "Healer",
  tank: "Tank",
  support: "Support",
  debuffer: "Debuffer"
};
