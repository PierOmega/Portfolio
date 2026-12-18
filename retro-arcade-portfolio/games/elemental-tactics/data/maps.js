// Map & Campaign definitions for Elemental Tactics

const TERRAIN = {
  plains: { name: "Plains", color: "#558b2f", accent: "#7cb342", moveCost: 1, defenseBonus: 0, coverPct: 0, icon: "🌱" },
  forest: { name: "Forest", color: "#254d1b", accent: "#387526", moveCost: 2, defenseBonus: 18, coverPct: 15, icon: "🌲" },
  mountain: { name: "Mountain", color: "#5d4037", accent: "#8d6e63", moveCost: 3, defenseBonus: 28, coverPct: 25, icon: "⛰️" },
  water: { name: "Water", color: "#0277bd", accent: "#29b6f6", moveCost: 99, defenseBonus: 0, coverPct: 0, impassable: true, icon: "🌊" },
  wall: { name: "Stone Wall", color: "#334155", accent: "#64748b", moveCost: 99, defenseBonus: 0, coverPct: 0, impassable: true, icon: "🧱" },
  castle: { name: "Bastion", color: "#475569", accent: "#cbd5e1", moveCost: 1, defenseBonus: 32, coverPct: 30, icon: "🏰" },
  village: { name: "Village", color: "#b45309", accent: "#f59e0b", moveCost: 1, defenseBonus: 12, coverPct: 10, icon: "🏘️" },
  arena: { name: "Arena Sand", color: "#7c2d12", accent: "#c2410c", moveCost: 1, defenseBonus: 0, coverPct: 0, icon: "🏟️" }
};

const MAPS = [
  {
    id: "map_01",
    name: "Genesis Plains",
    subtitle: "Chapter I • River Crossing",
    difficulty: "Normal",
    themeColor: "#38bdf8",
    description: "Cross the twin river bridges and defeat the rival vanguard using forest cover.",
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
      { unitId: "unit_003", x: 2, y: 7 },
      { unitId: "unit_039", x: 3, y: 8 },
      { unitId: "unit_044", x: 1, y: 8 },
      { unitId: "unit_022", x: 2, y: 9 },
      { unitId: "unit_009", x: 0, y: 8 },
      { unitId: "unit_035", x: 1, y: 9 }
    ],
    enemyDeploy: [
      { unitId: "unit_011", x: 9, y: 2 },
      { unitId: "unit_041", x: 8, y: 2 },
      { unitId: "unit_037", x: 10, y: 1 },
      { unitId: "unit_019", x: 9, y: 1 },
      { unitId: "unit_028", x: 11, y: 2 },
      { unitId: "unit_031", x: 10, y: 2 }
    ],
    victoryCondition: "defeat_all",
    victoryLabel: "Rout All Enemies",
    turnLimit: 18
  },
  {
    id: "map_02",
    name: "Gladiator Arena",
    subtitle: "Chapter II • Colosseum Trial",
    difficulty: "Challenging",
    themeColor: "#f97316",
    description: "Hold the central bastions for 10 turns or defeat every challenger inside the stone ring.",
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
      { unitId: "unit_003", x: 5, y: 7 },
      { unitId: "unit_039", x: 6, y: 7 },
      { unitId: "unit_044", x: 4, y: 8 },
      { unitId: "unit_022", x: 7, y: 8 },
      { unitId: "unit_009", x: 5, y: 8 },
      { unitId: "unit_019", x: 6, y: 8 }
    ],
    enemyDeploy: [
      { unitId: "unit_004", x: 5, y: 1 },
      { unitId: "unit_011", x: 6, y: 1 },
      { unitId: "unit_037", x: 4, y: 2 },
      { unitId: "unit_041", x: 7, y: 2 },
      { unitId: "unit_028", x: 5, y: 2 },
      { unitId: "unit_031", x: 6, y: 2 }
    ],
    victoryCondition: "survive",
    victoryLabel: "Survive 10 Turns or Rout",
    turnLimit: 10
  },
  {
    id: "map_03",
    name: "Elemental Stronghold",
    subtitle: "Chapter III • Crown Citadel",
    difficulty: "Boss",
    themeColor: "#a855f7",
    description: "Storm the twin bastion gates and defeat Archspirit Sylvareine to claim victory.",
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
      { unitId: "unit_003", x: 6, y: 8 },
      { unitId: "unit_039", x: 7, y: 8 },
      { unitId: "unit_044", x: 5, y: 9 },
      { unitId: "unit_011", x: 8, y: 9 },
      { unitId: "unit_022", x: 4, y: 9 },
      { unitId: "unit_009", x: 9, y: 9 },
      { unitId: "unit_035", x: 5, y: 10 },
      { unitId: "unit_015", x: 8, y: 10 }
    ],
    enemyDeploy: [
      { unitId: "unit_048", x: 5, y: 1, boss: true },
      { unitId: "unit_004", x: 8, y: 1 },
      { unitId: "unit_037", x: 4, y: 2 },
      { unitId: "unit_041", x: 9, y: 2 },
      { unitId: "unit_028", x: 4, y: 3 },
      { unitId: "unit_031", x: 9, y: 3 },
      { unitId: "unit_019", x: 5, y: 3 },
      { unitId: "unit_022", x: 8, y: 3 }
    ],
    victoryCondition: "defeat_boss",
    victoryLabel: "Defeat Boss Sylvareine",
    turnLimit: 22
  }
];
