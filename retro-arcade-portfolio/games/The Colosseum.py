#!/usr/bin/env python3
"""Gladiators Arena // The Colosseum
A turn-based Gauntlet RPG featuring the champions of Narm's Gladiators Arena.
Sprites and stats are derived directly from data/units.json.
"""

import math
import os
import random
import tkinter as tk

# Candidate directories where unit PNG sprites may reside
CANDIDATE_ASSET_DIRS = [
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets"),
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "gladiators-arena", "assets"),
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "narm-wars", "assets"),
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data"),
]
ASSET_DIR = next((d for d in CANDIDATE_ASSET_DIRS if os.path.isdir(d)), CANDIDATE_ASSET_DIRS[0])

SCENE_W, SCENE_H = 640, 280
ENEMY_BOX = 200

# The 10 Combatants in the Arena Gauntlet (derived from units.json with 'arena dei gladiatori' in lore)
# Sorted in a rising gauntlet difficulty progression:
GAUNTLET_FIGHTS = [
    {
        "id": "unit_023",
        "name": "Bram",
        "title": "The Searing Cyborg",
        "file": "unit_023.png",
        "element": "FIRE",
        "stars": 1,
        "role": "Tank",
        "hp": 1000,
        "max_hp": 1000,
        "attack": 120,
        "defense": 140,
        "speed": 120,
        "burst_name": "Scudo fiammante",
        "burst_desc": "Protegge gli alleati facendo fuoriuscire fiamme dall'armatura.",
        "lore": "Fabbro trasformato in cyborg con un'armatura arroventata, vuole diventare il nuovo re dell'arena dei gladiatori."
    },
    {
        "id": "unit_043",
        "name": "Aurelia",
        "title": "The Crowd Favorite",
        "file": "unit_043.png",
        "element": "EARTH",
        "stars": 2,
        "role": "Attacker",
        "hp": 1000,
        "max_hp": 1000,
        "attack": 220,
        "defense": 130,
        "speed": 190,
        "burst_name": "Pugno Tellurico",
        "burst_desc": "Scatena una raffica di colpi rinforzati dalla forza della terra.",
        "lore": "Una giovane lottatrice che ha imparato a incanalare la forza della terra nei propri pugni. Una delle favorite dell'arena."
    },
    {
        "id": "unit_029",
        "name": "Corwin",
        "title": "Temple Veteran",
        "file": "unit_029.png",
        "element": "LIGHT",
        "stars": 2,
        "role": "Support",
        "hp": 1050,
        "max_hp": 1050,
        "attack": 150,
        "defense": 170,
        "speed": 190,
        "burst_name": "Scudo di Luce",
        "burst_desc": "Erige una barriera luminosa che riduce il danno subito.",
        "lore": "Scudiero del tempio che ha imparato a proiettare barriere di luce. In passato combatteva all'arena dei gladiatori."
    },
    # --- INFIRMARY 1 (Petra, unit_017) ---
    {
        "id": "unit_056",
        "name": "Tigris",
        "title": "The Arena Beast",
        "file": "unit_056.png",
        "element": "LIGHT",
        "stars": 2,
        "role": "Tank",
        "hp": 1300,
        "max_hp": 1300,
        "attack": 140,
        "defense": 180,
        "speed": 135,
        "burst_name": "Scudo Felino",
        "burst_desc": "Aumenta di molto la difesa dell'alleato con gli HP più bassi.",
        "lore": "Uno degli ultimi sopravvissuti di un'antica razza di Narm, padre di Khao. Noto a tutti come la bestia dell'arena dei gladiatori."
    },
    {
        "id": "unit_063",
        "name": "Dan",
        "title": "Crown Challenger",
        "file": "unit_063.png",
        "element": "FIRE",
        "stars": 3,
        "role": "Attacker",
        "hp": 1300,
        "max_hp": 1300,
        "attack": 160,
        "defense": 110,
        "speed": 120,
        "burst_name": "Pugno veloce",
        "burst_desc": "Infligge danni ad un nemico ed incrementa la propria velocità.",
        "lore": "Guerriero forgiato nell'arena dei gladiatori, assieme a Tom cerca di sconfiggere la regina dei gladiatori."
    },
    {
        "id": "unit_054",
        "name": "Alo",
        "title": "Radiant Weaponsmith",
        "file": "unit_054.png",
        "element": "LIGHT",
        "stars": 3,
        "role": "Attacker",
        "hp": 1400,
        "max_hp": 1400,
        "attack": 180,
        "defense": 170,
        "speed": 120,
        "burst_name": "Martello accecante",
        "burst_desc": "Infligge grandi danni e riduce la velocità del nemico.",
        "lore": "Fabbro che forgia armi e armature abbaglianti per difendere la sua città. Le testa personalmente nell'arena dei gladiatori."
    },
    # --- INFIRMARY 2 (Petra, unit_017) ---
    {
        "id": "unit_062",
        "name": "Tom",
        "title": "Iron Stalwart",
        "file": "unit_062.png",
        "element": "FIRE",
        "stars": 3,
        "role": "Tank",
        "hp": 1600,
        "max_hp": 1600,
        "attack": 140,
        "defense": 170,
        "speed": 120,
        "burst_name": "Pugno difensivo",
        "burst_desc": "Infligge danni ad un nemico ed incrementa la propria difesa.",
        "lore": "Guerriero forgiato nell'arena dei gladiatori, rivale di Dan."
    },
    {
        "id": "unit_008",
        "name": "Bouldra",
        "title": "Mountain Colossus",
        "file": "unit_008.png",
        "element": "EARTH",
        "stars": 4,
        "role": "Tank",
        "hp": 3200,
        "max_hp": 3200,
        "attack": 200,
        "defense": 440,
        "speed": 80,
        "burst_name": "Fortezza Vivente",
        "burst_desc": "Assorbe i colpi al posto degli alleati per un turno.",
        "lore": "Una gigantessa della montagna il cui scudo non è mai stato sfondato. Partecipa saltuariamente all'arena dei gladiatori."
    },
    {
        "id": "unit_010",
        "name": "Vexis",
        "title": "The Dark Legend / Former King",
        "file": "unit_010.png",
        "element": "DARK",
        "stars": 5,
        "role": "Attacker",
        "hp": 2100,
        "max_hp": 2100,
        "attack": 480,
        "defense": 200,
        "speed": 280,
        "burst_name": "Eclipse Totale",
        "burst_desc": "Oscura il campo di battaglia e infligge danni massicci a tutti i nemici.",
        "lore": "La leggenda nera. Si dice che Vexis abbia affrontato da solo un intero esercito. In passato era il re dell'arena dei gladiatori."
    },
    # --- INFIRMARY 3 (Petra, unit_017) ---
    {
        "id": "unit_064",
        "name": "Qin",
        "title": "The Queen of Gladiators (CHAMPION)",
        "file": "unit_064.png",
        "element": "FIRE",
        "stars": 5,
        "role": "Attacker",
        "hp": 2000,
        "max_hp": 2000,
        "attack": 200,
        "defense": 170,
        "speed": 150,
        "burst_name": "Pugno devastante",
        "burst_desc": "Infligge danni ad un nemico ed incrementa la propria difesa, velocità e attacco.",
        "lore": "La regina dei gladiatori. La lottatrice più forte dell'arena."
    }
]

# The Healer Character (Unit_017, Petra - never fought in the arena!)
HEALER_PETRA = {
    "id": "unit_017",
    "name": "Petra",
    "title": "Arena Herbalist",
    "file": "unit_017.png",
    "element": "EARTH",
    "stars": 1,
    "role": "Healer & Apothecary",
    "hp": 800,
    "attack": 120,
    "defense": 110,
    "speed": 140,
    "burst_name": "Radici curative",
    "lore": "Erborista che intrappola i nemici con radici. Le sue conoscenze le permettono di guarire i combattenti dell'arena dei gladiatori."
}

ELEMENT_COLORS = {
    "FIRE": "#ef4444",
    "WATER": "#3b82f6",
    "EARTH": "#22c55e",
    "LIGHT": "#eab308",
    "DARK": "#a855f7"
}


class Player:
    def __init__(self):
        self.max_hp = 1600
        self.hp = 1600
        self.attack = 240
        self.defense = 160
        self.speed = 170
        self.potions = 3
        self.max_potions = 3
        self.burst_gauge = 0  # 0 to 100%
        self.gold = 0
        self.bouts_won = 0

    def heal(self, amount):
        healed = min(amount, self.max_hp - self.hp)
        self.hp += healed
        return healed

    def full_restore(self):
        healed = self.max_hp - self.hp
        self.hp = self.max_hp
        potions_refilled = self.max_potions - self.potions
        self.potions = self.max_potions
        return healed, potions_refilled


class GladiatorsArena:
    def __init__(self, root):
        self.root = root
        root.title("Gladiators Arena // Colosseum Gauntlet")
        root.resizable(False, False)
        os.makedirs(ASSET_DIR, exist_ok=True)

        self.images = {}
        self.choices = []
        self.player = None
        self.enemy = None
        self.fight_idx = 0  # 0 to 9 (10 fights)
        self.current_state = "battle"  # 'battle' or 'infirmary'
        self.guarding = False
        self.enemy_turns = 0

        # UI Canvas
        self.canvas = tk.Canvas(root, width=SCENE_W, height=SCENE_H,
                                highlightthickness=0, bg="#0d1117")
        self.canvas.pack()

        # Status Bar
        self.status = tk.Label(root, anchor="w", padx=10, pady=5,
                               bg="#161b22", fg="#f0f6fc",
                               font=("Courier", 11, "bold"))
        self.status.pack(fill="x")

        # Scrollable Battle / Dialogue Log
        self.log_box = tk.Text(root, height=8, wrap="word", state="disabled",
                               bg="#0b0e14", fg="#c9d1d9",
                               font=("Courier", 10))
        self.log_box.pack(fill="x", padx=8, pady=4)

        # Action Buttons
        self.button_bar = tk.Frame(root, bg="#161b22")
        self.button_bar.pack(fill="x", pady=6)
        root.bind("<Key>", self.on_key)

        self.new_game()

    # ---------- Asset Loading ----------
    def find_sprite_file(self, filename):
        for candidate in CANDIDATE_ASSET_DIRS:
            p = os.path.join(candidate, filename)
            if os.path.isfile(p):
                return p
        return None

    def load_unit_sprite(self, filename, zoom_factor=3):
        if filename in self.images:
            return self.images[filename]
        filepath = self.find_sprite_file(filename)
        if not filepath:
            return None
        try:
            raw = tk.PhotoImage(file=filepath)
            scaled = raw.zoom(zoom_factor)
            self.images[filename] = scaled
            return scaled
        except Exception as e:
            print(f"[GladiatorsArena] Warning: could not load {filename}: {e}")
            return None

    # ---------- Scene Drawing ----------
    def draw_arena_scene(self, unit_info, is_healer=False):
        c = self.canvas
        c.delete("all")

        if is_healer:
            # Infirmary Room: Calming jade-green stone masonry & healing sanctuary
            c.create_rectangle(0, 0, SCENE_W, 200, fill="#0f291e", outline="")
            c.create_rectangle(0, 200, SCENE_W, SCENE_H, fill="#081812", outline="")
            # Decorative apothecary shelves & banners
            c.create_line(0, 200, SCENE_W, 200, fill="#22c55e", width=2)
            c.create_text(SCENE_W // 2, 22, text="🌿 THE GLADIATORS INFIRMARY // APOTHECARY",
                          fill="#4ade80", font=("Courier", 13, "bold"))
            c.create_text(SCENE_W // 2, 42, text="Tended by Herbalist Petra (Unit 017)",
                          fill="#86efac", font=("Courier", 10))
        else:
            # Colosseum Sands: Sandy ground and dark stone arches with torchglow
            c.create_rectangle(0, 0, SCENE_W, 195, fill="#1c1613", outline="")
            c.create_rectangle(0, 195, SCENE_W, SCENE_H, fill="#8c6d36", outline="")
            c.create_line(0, 195, SCENE_W, 195, fill="#d4af37", width=2)
            # Pillars / Arches
            for x in range(30, SCENE_W, 100):
                c.create_rectangle(x, 40, x + 35, 195, fill="#2d241e", outline="#3f3229")
                c.create_oval(x + 10, 48, x + 25, 63, fill="#e65100", outline="#ffe082")
            # Title
            round_num = self.fight_idx + 1
            boss_tag = "👑 FINAL CHAMPIONSHIP BOUT" if round_num == 10 else f"⚔️ BOUT {round_num} / {len(GAUNTLET_FIGHTS)}"
            c.create_text(SCENE_W // 2, 20, text=f"COLOSSEUM GAUNTLET // {boss_tag}",
                          fill="#facc15", font=("Courier", 12, "bold"))

        # Sprite Rendering (Centered above the ground line)
        cx = SCENE_W // 2
        bottom_y = 230
        sprite = self.load_unit_sprite(unit_info["file"], zoom_factor=3)

        if sprite:
            c.create_image(cx, bottom_y, image=sprite, anchor="s")
        else:
            # Styled fallback box with unit initials
            color = ELEMENT_COLORS.get(unit_info.get("element", "FIRE"), "#eab308")
            c.create_rectangle(cx - 50, bottom_y - 120, cx + 50, bottom_y,
                               fill="#161b22", outline=color, width=3)
            c.create_text(cx, bottom_y - 60, text=unit_info["name"],
                          fill="#ffffff", font=("Courier", 14, "bold"))

        # HP Bar & Unit Label (during battle)
        if not is_healer and self.enemy:
            e = self.enemy
            color = ELEMENT_COLORS.get(e["element"], "#ffffff")
            name_text = f"{e['name']} ({e['stars']}★ {e['element']} {e['role']}) - {e['title']}"
            c.create_text(cx, 48, text=name_text, fill=color, font=("Courier", 11, "bold"))

            # Health bar above enemy
            bar_w = 220
            bar_h = 10
            bar_x = cx - bar_w // 2
            bar_y = 65
            hp_ratio = max(0.0, e["hp"] / e["max_hp"])

            c.create_rectangle(bar_x - 1, bar_y - 1, bar_x + bar_w + 1, bar_y + bar_h + 1,
                               fill="#0d1117", outline="#ffffff", width=1)
            c.create_rectangle(bar_x, bar_y, bar_x + int(bar_w * hp_ratio), bar_y + bar_h,
                               fill=color, outline="")
            c.create_text(cx, bar_y + 18, text=f"{max(0, int(e['hp']))} / {e['max_hp']} HP",
                          fill="#ffffff", font=("Courier", 9, "bold"))

    def update_status(self):
        p = self.player
        round_display = f"Bout {min(self.fight_idx + 1, 10)}/10"
        self.status.config(
            text=f"GAUNTLET: {round_display}  |  "
                 f"HP: {max(0, int(p.hp))}/{p.max_hp}  |  "
                 f"BURST: {p.burst_gauge}%  |  "
                 f"POTIONS: {p.potions}/{p.max_potions}  |  "
                 f"GOLD: {p.gold} 💰"
        )

    def say(self, message):
        self.log_box.config(state="normal")
        self.log_box.insert("end", message + "\n")
        self.log_box.see("end")
        self.log_box.config(state="disabled")

    def set_choices(self, choices):
        self.choices = choices
        for widget in self.button_bar.winfo_children():
            widget.destroy()
        for i, (label, callback) in enumerate(choices, 1):
            btn = tk.Button(self.button_bar, text=f"[{i}] {label}",
                            bg="#21262d", fg="#f0f6fc", activebackground="#30363d",
                            activeforeground="#58a6ff", relief="flat", padx=10, pady=4,
                            font=("Courier", 10, "bold"), command=callback)
            btn.pack(side="left", padx=5)

    def on_key(self, event):
        if event.char.isdigit():
            idx = int(event.char) - 1
            if 0 <= idx < len(self.choices):
                self.choices[idx][1]()

    # ---------- Game Flow ----------
    def new_game(self):
        self.log_box.config(state="normal")
        self.log_box.delete("1.0", "end")
        self.log_box.config(state="disabled")

        self.player = Player()
        self.fight_idx = 0
        self.enemy = None
        self.current_state = "battle"

        self.say("=== WELCOME TO THE GLADIATORS ARENA GAUNTLET ===")
        self.say("Survive 10 grueling bouts against Narm's strongest arena champions.")
        self.say("Every 3 fights, rest in the infirmary with Herbalist Petra (Unit 017) to restore HP.")
        self.say("Conquer the sands and defeat Queen Qin to claim the arena crown!\n")

        self.start_current_fight()

    def start_current_fight(self):
        self.current_state = "battle"
        self.enemy_turns = 0
        f_data = GAUNTLET_FIGHTS[self.fight_idx]

        self.enemy = {
            "id": f_data["id"],
            "name": f_data["name"],
            "title": f_data["title"],
            "file": f_data["file"],
            "element": f_data["element"],
            "stars": f_data["stars"],
            "role": f_data["role"],
            "hp": f_data["hp"],
            "max_hp": f_data["max_hp"],
            "attack": f_data["attack"],
            "defense": f_data["defense"],
            "speed": f_data["speed"],
            "burst_name": f_data["burst_name"],
            "burst_desc": f_data["burst_desc"],
            "lore": f_data["lore"]
        }

        self.say(f"--- [BOUT {self.fight_idx + 1} / 10] ---")
        self.say(f"An opponent enters the arena: {self.enemy['name']} ({self.enemy['stars']}★ {self.enemy['element']} {self.enemy['role']})!")
        self.say(f"Lore: \"{self.enemy['lore']}\"")
        self.say(f"Enemy Stats: HP {self.enemy['hp']} | ATK {self.enemy['attack']} | DEF {self.enemy['defense']}\n")

        self.fight_menu()

    def fight_menu(self):
        self.draw_arena_scene(self.enemy, is_healer=False)
        self.update_status()

        choices = [
            ("Attack", lambda: self.combat_action("attack")),
            ("Defend", lambda: self.combat_action("defend")),
            (f"Potion ({self.player.potions})", lambda: self.combat_action("potion"))
        ]

        # Burst option available if gauge is full (100%)
        if self.player.burst_gauge >= 100:
            choices.append(("💥 BURST (100%)", lambda: self.combat_action("burst")))

        self.set_choices(choices)

    def combat_action(self, action):
        p, e = self.player, self.enemy
        self.guarding = False

        if action == "attack":
            # Real damage formula reflecting ATK vs DEF
            variance = random.uniform(0.9, 1.15)
            dmg = max(35, int((p.attack * variance) - (e["defense"] * 0.35)))
            is_crit = random.random() < 0.15
            if is_crit:
                dmg = int(dmg * 1.5)
                self.say("🔥 CRITICAL HIT! Your weapon strikes true!")

            e["hp"] -= dmg
            p.burst_gauge = min(100, p.burst_gauge + 25)
            self.say(f"You strike {e['name']} for {dmg} damage! (Burst +25%)")

        elif action == "burst":
            p.burst_gauge = 0
            dmg = int(p.attack * 2.2)
            e["hp"] -= dmg
            self.say(f"💥 CHALLENGER BURST: YOU UNLEASH A SEISMIC BLOW!")
            self.say(f"Direct armor penetration! {e['name']} suffers {dmg} massive damage!")

        elif action == "defend":
            self.guarding = True
            p.burst_gauge = min(100, p.burst_gauge + 15)
            self.say("🛡️ You assume an iron guard. Incoming damage halved; burst charged +15%!")

        elif action == "potion":
            if p.potions <= 0:
                self.say("⚠️ Out of healing potions! You lose your opening.")
            else:
                p.potions -= 1
                healed = p.heal(600)
                self.say(f"🧪 You drink an apothecary vial and recover {healed} HP.")

        # Check enemy defeat
        if e["hp"] <= 0:
            return self.win_bout()

        # Enemy turn
        self.enemy_turn()

    def enemy_turn(self):
        p, e = self.player, self.enemy
        self.enemy_turns += 1

        # Enemy Burst every 4 turns
        if self.enemy_turns % 4 == 0:
            raw_dmg = int(e["attack"] * 1.6)
            dmg = max(40, int(raw_dmg - p.defense * 0.35))
            if self.guarding:
                dmg //= 2
            p.hp -= dmg
            p.burst_gauge = min(100, p.burst_gauge + 20)
            self.say(f"⚡ {e['name']} activates BURST: [{e['burst_name']}]!")
            self.say(f"{e['burst_desc']}")
            self.say(f"The attack batters your defenses for {dmg} damage!")
        else:
            variance = random.uniform(0.85, 1.15)
            dmg = max(25, int((e["attack"] * variance) - (p.defense * 0.4)))
            if self.guarding:
                dmg //= 2
            p.hp -= dmg
            p.burst_gauge = min(100, p.burst_gauge + 10)
            self.say(f"{e['name']} strikes you for {dmg} damage.")

        if p.hp <= 0:
            return self.game_over()

        self.fight_menu()

    def win_bout(self):
        e = self.enemy
        bounty = 40 + self.fight_idx * 15
        self.player.gold += bounty
        self.player.bouts_won += 1
        self.say(f"\n🎉 VICTORY! You defeated {e['name']}!")
        self.say(f"Bounty rewarded: +{bounty} Gold.\n")

        self.fight_idx += 1

        # Check if entire gauntlet cleared (10 fights)
        if self.fight_idx >= len(GAUNTLET_FIGHTS):
            return self.victory()

        # Check if every 3 fights: enter Infirmary!
        if self.fight_idx % 3 == 0:
            self.set_choices([("Enter Infirmary", self.enter_infirmary)])
        else:
            self.set_choices([("Next Bout", self.start_current_fight)])

    # ---------- Infirmary Resting ----------
    def enter_infirmary(self):
        self.current_state = "infirmary"
        self.draw_arena_scene(HEALER_PETRA, is_healer=True)
        self.update_status()

        stop_num = self.fight_idx // 3
        self.say(f"\n=== 🌿 GLADIATORS INFIRMARY (REST STOP {stop_num}/3) ===")
        self.say("Herbalist Petra (Unit 017) welcomes you warmly:")
        self.say("\"Rest here, gladiator. The sand is fierce, but my roots and medicinal poultices will mend your flesh and spirit.\"")

        self.set_choices([
            ("Rest & Heal", self.heal_at_infirmary),
            ("Return to Arena", self.start_current_fight)
        ])

    def heal_at_infirmary(self):
        p = self.player
        healed, refilled = p.full_restore()
        self.say(f"✨ Petra tends your wounds! You recovered {healed} HP and refilled {refilled} Potions.")
        self.say("Your vigor is fully restored. The crowd is clamoring for your next fight!")
        self.update_status()
        self.set_choices([("Enter Next Bout", self.start_current_fight)])

    # ---------- Game Over / Victory ----------
    def game_over(self):
        self.update_status()
        self.say("\n💀 YOU COLLAPSE UPON THE ARENA SANDS... GAME OVER.")
        self.say(f"You survived {self.player.bouts_won} bouts and earned {self.player.gold} gold.")
        self.set_choices([
            ("Restart Gauntlet", self.new_game),
            ("Quit", self.root.destroy)
        ])

    def victory(self):
        self.update_status()
        p = self.player
        final_score = p.gold + p.hp + p.potions * 100
        self.say("\n🏆 GLORY TO THE NEW ARENA SUPREME CHAMPION!")
        self.say("You defeated Queen Qin and conquered all 10 bouts of the Gladiators Arena!")
        self.say(f"Final Gold: {p.gold} | Remaining HP: {p.hp} | Score: {final_score}")
        self.say("The colosseum stands and roars in your honor!")
        self.set_choices([
            ("Play Again", self.new_game),
            ("Quit", self.root.destroy)
        ])


if __name__ == "__main__":
    window = tk.Tk()
    app = GladiatorsArena(window)
    window.mainloop()
