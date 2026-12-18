// Map definitions for Elemental Tactics

const TERRAIN = {
  plains: { name: "Plains", color: "#7cb342", moveCost: 1, defenseBonus: 0 },
  forest: { name: "Forest", color: "#33691e", moveCost: 2, defenseBonus: 20 },
  mountain: { name: "Mountain", color: "#795548", moveCost: 3, defenseBonus: 30, impassable: false },
  water: { name: "Water", color: "#2196f3", moveCost: 3, defenseBonus: 0, impassable: true },
  wall: { name: "Wall", color: "#424242", moveCost: 99, defenseBonus: 0, impassable: true },
  castle: { name: "Castle", color: "#9e9e9e", moveCost: 1, defenseBonus: 40 },
  village: { name: "Village", color: "#ff9800", moveCost: 1, defenseBonus: 10 },
  arena: { name: "Arena", color: "#e91e63", moveCost: 1, defenseBonus: 0 }
};

const MAPS = [
  {
    id: "map_01",
    name: "Genesis Plains",
    description: "The starting grounds where our heroes begin their journey.",
    width: 12,
    height: 10,
    terrain: [
      ["plains","plains","plains","forest","forest","plains","plains","plains","plains","plains","plains","plains"],
      ["plains","plains","forest","forest","plains","plains","plains","forest","forest","plains","plains","plains"],
      ["plains","forest","forest","plains","plains","plains","plains","forest","plains","plains","plains","plains"],
      ["forest","forest","plains","plains","plains","water","water","plains","plains","plains","forest","forest"],
      ["forest","plains","plains","plains","water","water","water","plains","plains","plains","forest","plains"],
      ["plains","plains","plains","plains","plains","water","plains","plains","plains","plains","plains","plains"],
      ["plains","plains","forest","plains","plains","plains","plains","plains","forest","plains","plains","plains"],
      ["plains","forest","forest","plains","plains","plains","plains","forest","forest","plains","plains","plains"],
      ["plains","plains","plains","plains","forest","forest","plains","plains","plains","plains","plains","plains"],
      ["plains","plains","plains","plains","plains","plains","plains","plains","plains","plains","plains","plains"]
    ],
    playerDeploy: [
      { unitId: "unit_003", x: 1, y: 8 },
      { unitId: "unit_009", x: 2, y: 8 },
      { unitId: "unit_044", x: 1, y: 9 },
      { unitId: "unit_039", x: 2, y: 9 },
      { unitId: "unit_035", x: 0, y: 8 },
      { unitId: "unit_015", x: 0, y: 9 }
    ],
    enemyDeploy: [
      { unitId: "unit_048", x: 10, y: 1 },
      { unitId: "unit_004", x: 9, y: 2 },
      { unitId: "unit_011", x: 10, y: 2 },
      { unitId: "unit_037", x: 11, y: 1 },
      { unitId: "unit_041", x: 9, y: 1 },
      { unitId: "unit_028", x: 11, y: 2 }
    ],
    victoryCondition: "defeat_all",
    turnLimit: 20
  },
  {
    id: "map_02",
    name: "Gladiator Arena",
    description: "The infamous arena where champions are forged in battle.",
    width: 12,
    height: 10,
    terrain: [
      ["wall","wall","wall","wall","wall","wall","wall","wall","wall","wall","wall","wall"],
      ["wall","arena","arena","arena","arena","arena","arena","arena","arena","arena","arena","wall"],
      ["wall","arena","arena","arena","arena","arena","arena","arena","arena","arena","arena","wall"],
      ["wall","arena","arena","wall","wall","arena","arena","wall","wall","arena","arena","wall"],
      ["wall","arena","arena","wall","castle","arena","arena","castle","wall","arena","arena","wall"],
      ["wall","arena","arena","arena","arena","arena","arena","arena","arena","arena","arena","wall"],
      ["wall","arena","arena","arena","arena","arena","arena","arena","arena","arena","arena","wall"],
      ["wall","arena","arena","wall","wall","arena","arena","wall","wall","arena","arena","wall"],
      ["wall","arena","arena","arena","arena","arena","arena","arena","arena","arena","arena","wall"],
      ["wall","wall","wall","wall","wall","wall","wall","wall","wall","wall","wall","wall"]
    ],
    playerDeploy: [
      { unitId: "unit_003", x: 5, y: 8 },
      { unitId: "unit_044", x: 6, y: 8 },
      { unitId: "unit_039", x: 4, y: 8 },
      { unitId: "unit_009", x: 3, y: 8 },
      { unitId: "unit_022", x: 8, y: 8 },
      { unitId: "unit_019", x: 7, y: 8 }
    ],
    enemyDeploy: [
      { unitId: "unit_048", x: 5, y: 1 },
      { unitId: "unit_004", x: 6, y: 1 },
      { unitId: "unit_037", x: 4, y: 1 },
      { unitId: "unit_011", x: 7, y: 1 },
      { unitId: "unit_041", x: 5, y: 2 },
      { unitId: "unit_031", x: 6, y: 2 }
    ],
    victoryCondition: "survive",
    turnLimit: 15
  },
  {
    id: "map_03",
    name: "Elemental Stronghold",
    description: "The dark fortress where the forces of chaos gather.",
    width: 14,
    height: 12,
    terrain: [
      ["mountain","mountain","forest","forest","plains","plains","plains","plains","forest","forest","mountain","mountain","mountain","mountain"],
      ["mountain","forest","forest","plains","plains","plains","water","water","plains","plains","forest","forest","mountain","mountain"],
      ["forest","forest","plains","plains","plains","water","water","water","plains","plains","plains","forest","forest","mountain"],
      ["forest","plains","plains","plains","plains","plains","water","plains","plains","plains","plains","plains","forest","forest"],
      ["plains","plains","plains","wall","wall","plains","plains","plains","wall","wall","plains","plains","plains","forest"],
      ["plains","plains","wall","castle","castle","plains","plains","plains","castle","castle","wall","plains","plains","plains"],
      ["plains","plains","wall","castle","castle","plains","plains","plains","castle","castle","wall","plains","plains","plains"],
      ["plains","plains","plains","wall","wall","plains","plains","plains","wall","wall","plains","plains","plains","plains"],
      ["forest","plains","plains","plains","plains","plains","plains","plains","plains","plains","plains","plains","plains","forest"],
      ["forest","forest","plains","plains","plains","water","water","plains","plains","plains","plains","forest","forest","forest"],
      ["mountain","forest","forest","plains","plains","plains","water","water","plains","plains","forest","forest","mountain","mountain"],
      ["mountain","mountain","forest","forest","plains","plains","plains","plains","forest","forest","mountain","mountain","mountain","mountain"]
    ],
    playerDeploy: [
      { unitId: "unit_003", x: 6, y: 10 },
      { unitId: "unit_009", x: 7, y: 10 },
      { unitId: "unit_044", x: 5, y: 10 },
      { unitId: "unit_039", x: 6, y: 11 },
      { unitId: "unit_035", x: 8, y: 10 },
      { unitId: "unit_015", x: 4, y: 10 },
      { unitId: "unit_022", x: 9, y: 10 },
      { unitId: "unit_028", x: 7, y: 11 }
    ],
    enemyDeploy: [
      { unitId: "unit_048", x: 5, y: 1 },
      { unitId: "unit_004", x: 8, y: 1 },
      { unitId: "unit_037", x: 4, y: 1 },
      { unitId: "unit_011", x: 9, y: 1 },
      { unitId: "unit_041", x: 4, y: 2 },
      { unitId: "unit_031", x: 8, y: 2 },
      { unitId: "unit_019", x: 5, y: 3 },
      { unitId: "unit_028", x: 7, y: 3 }
    ],
    victoryCondition: "defeat_boss",
    turnLimit: 25
  }
];
