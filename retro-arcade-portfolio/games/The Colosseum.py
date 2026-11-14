#!/usr/bin/env python3
"""Gladiators Arena // The Colosseum
A turn-based Gauntlet RPG featuring the champions of Narm's Gladiators Arena.
Uses Star Divider UI overlay, Volcano & Default backgrounds, no potions.
Burst heals the player for a small amount of HP.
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

# Canvas dimensions matching the star divider (720x512)
SCENE_W, SCENE_H = 720, 512

# The 10 Combatants in the Arena Gauntlet (derived from units.json with 'arena dei gladiatori' in lore)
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
        "burst_desc": "Protects allies by releasing flames from his armor.",
        "lore": "Forge-hardened cyborg eager to conquer the Colosseum."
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
        "burst_desc": "Channels tectonic earth energy into devastating punches.",
        "lore": "Channels tectonic earth energy into devastating punches."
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
        "burst_desc": "Projects a luminous barrier that reduces incoming damage.",
        "lore": "Former temple squire seasoned by years in the arena pit."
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
        "burst_desc": "Massively boosts the defense of the ally with lowest HP.",
        "lore": "Ancient primal guardian known as the beast of the sands."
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
        "burst_desc": "A rapid flurry of fiery punches.",
        "lore": "Swift boxer climbing the ranks to challenge the crown."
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
        "burst_desc": "A blinding hammer strike that shatters armor.",
        "lore": "Fabled craftsman wielding a blinding arena hammer."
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
        "burst_name": "Aura bollente",
        "burst_desc": "Radiates scalding heat, damaging all nearby.",
        "lore": "An indomitable wall who radiates boiling combat fury."
    },
    {
        "id": "unit_008",
        "name": "Bouldra",
        "title": "Titan of the Pit",
        "file": "unit_008.png",
        "element": "EARTH",
        "stars": 4,
        "role": "Tank",
        "hp": 3200,
        "max_hp": 3200,
        "attack": 200,
        "defense": 440,
        "speed": 80,
        "burst_name": "Fortezza Terrestre",
        "burst_desc": "Erects an impenetrable earthen fortress.",
        "lore": "Living mountain of stone; unmatched defensive fortitude."
    },
    {
        "id": "unit_010",
        "name": "Vexis",
        "title": "Shadow Sovereign",
        "file": "unit_010.png",
        "element": "DARK",
        "stars": 5,
        "role": "Attacker",
        "hp": 2100,
        "max_hp": 2100,
        "attack": 480,
        "defense": 200,
        "speed": 280,
        "burst_name": "Lame Oscure",
        "burst_desc": "Dark blades that slice through all defenses.",
        "lore": "Lethal dark assassin reigning undefeated over contenders."
    },
    # --- INFIRMARY 3 (Petra, unit_017) ---
    {
        "id": "unit_064",
        "name": "Qin",
        "title": "Queen of Gladiators",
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
        "burst_desc": "A devastating punch that boosts her own stats.",
        "lore": "The undisputed monarch of the Colosseum. Final Boss."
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
    "lore": "My soothing herbs and medicinal roots will restore your strength."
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
        self.max_hp = 2000
        self.hp = 2000
        self.attack = 240
        self.defense = 160
        self.speed = 170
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
        return healed


class GladiatorsArena:
    def __init__(self, root):
        self.root = root
        root.title("Gladiators Arena // Colosseum Gauntlet")
        root.resizable(False, False)
        root.configure(bg="#070a12")
        os.makedirs(ASSET_DIR, exist_ok=True)

        self.images = {}
        self.bg_images = {}
        self.choices = []
        self.player = None
        self.enemy = None
        self.fight_idx = 0  # 0 to 9 (10 fights)
        self.current_state = "battle"  # 'battle' or 'infirmary'
        self.guarding = False
        self.enemy_turns = 0

        # UI Canvas (720x512 to match star divider)
        self.canvas = tk.Canvas(root, width=SCENE_W, height=SCENE_H,
                                highlightthickness=0, bg="#070a12")
        self.canvas.pack()

        # Status Bar
        self.status = tk.Label(root, anchor="w", padx=10, pady=5,
                               bg="#161b22", fg="#f0f6fc",
                               font=("Courier", 11, "bold"))
        self.status.pack(fill="x")

        # Scrollable Battle / Dialogue Log
        self.log_box = tk.Text(root, height=6, wrap="word", state="disabled",
                               bg="#0b0e14", fg="#c9d1d9",
                               font=("Courier", 10))
        self.log_box.pack(fill="x", padx=8, pady=4)

        # Action Buttons
        self.button_bar = tk.Frame(root, bg="#161b22")
        self.button_bar.pack(fill="x", pady=6)
        root.bind("<Key>", self.on_key)

        # Preload backgrounds
        self.preload_backgrounds()

        self.new_game()

    # ---------- Asset Loading ----------
    def preload_backgrounds(self):
        """Preload star divider UI and background images."""
        bg_files = {
            "star_divider": "star_divider_ui.png",
            "bg_volcano": "bg_volcano.png",
            "bg_default": "bg_default.png"
        }
        for key, filename in bg_files.items():
            filepath = self.find_sprite_file(filename)
            if filepath:
                try:
                    raw = tk.PhotoImage(file=filepath)
                    self.bg_images[key] = raw
                except Exception as e:
                    print(f"[GladiatorsArena] Warning: could not load {filename}: {e}")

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

    # ---------- Scene Drawing with Star Divider UI ----------
    def draw_arena_scene(self, unit_info, is_healer=False):
        c = self.canvas
        c.delete("all")

        # === STEP 1: Full-screen background ===
        bg_key = "bg_default" if is_healer else "bg_volcano"
        bg_img = self.bg_images.get(bg_key)
        if bg_img:
            # Scale background to canvas using subsample
            bg_w, bg_h = bg_img.width(), bg_img.height()
            # We need to fit 576x1024 into 720x512, so we subsample vertically
            sub_x = max(1, bg_w // SCENE_W)
            sub_y = max(1, bg_h // SCENE_H)
            try:
                scaled_bg = bg_img.subsample(sub_x, sub_y)
                self.bg_images["_scaled_bg"] = scaled_bg  # keep reference
                c.create_image(SCENE_W // 2, SCENE_H // 2, image=scaled_bg, anchor="center")
            except Exception:
                c.create_rectangle(0, 0, SCENE_W, SCENE_H,
                                   fill="#064e3b" if is_healer else "#1a0b06", outline="")
        else:
            c.create_rectangle(0, 0, SCENE_W, SCENE_H,
                               fill="#064e3b" if is_healer else "#1a0b06", outline="")

        # Dim overlay for readability
        c.create_rectangle(0, 0, SCENE_W, SCENE_H, fill="#070a12",
                           stipple="gray25", outline="")

        # === STEP 2: Enemy/Petra sprite in top-right window (380, 22, 316, 196) ===
        sprite = self.load_unit_sprite(unit_info["file"], zoom_factor=3)
        if sprite:
            # Center sprite in the TR box
            tr_cx = 380 + 316 // 2  # ~538
            tr_cy = 22 + 196 // 2   # ~120
            c.create_image(tr_cx, tr_cy, image=sprite, anchor="center")
        else:
            # Fallback colored rectangle
            color = ELEMENT_COLORS.get(unit_info.get("element", "FIRE"), "#eab308")
            c.create_rectangle(420, 50, 660, 190, fill="#161b22", outline=color, width=3)
            c.create_text(540, 120, text=unit_info["name"],
                          fill="#ffffff", font=("Courier", 14, "bold"))

        # === STEP 3: Star Divider overlay on top ===
        divider = self.bg_images.get("star_divider")
        if divider:
            c.create_image(0, 0, image=divider, anchor="nw")

        # === STEP 4: Fill the 5 boxes with content ===
        if is_healer:
            self._draw_top_left_petra(c)
        elif self.enemy:
            self._draw_top_left_enemy(c)

        self._draw_bottom_left_player(c)
        self._draw_bottom_right_log(c)

        if is_healer:
            self._draw_bottom_center_infirmary(c)
        elif self.current_state == "battle":
            self._draw_bottom_center_battle(c)

    # --- TOP LEFT: ENEMY DATA (box area: 22-341 x, 20-219 y) ---
    def _draw_top_left_enemy(self, c):
        x, y = 32, 28
        e = self.enemy
        elem_col = ELEMENT_COLORS.get(e["element"], "#ffffff")

        c.create_text(x, y + 10, anchor="w",
                      text=f"⚔️ BOUT {self.fight_idx + 1}/10 // ARENA OPPONENT",
                      fill="#94a3b8", font=("Courier", 9, "bold"))

        c.create_text(x, y + 32, anchor="w",
                      text=e["name"].upper(),
                      fill="#ffffff", font=("Courier", 18, "bold"))

        star_str = "★" * e["stars"] + "☆" * (5 - e["stars"])
        c.create_text(x, y + 50, anchor="w",
                      text=f"{star_str} {e['element']} // {e['role'].upper()}",
                      fill=elem_col, font=("Courier", 10, "bold"))

        # HP Bar
        bar_x, bar_y, bar_w, bar_h = x, y + 64, 290, 14
        hp_ratio = max(0.0, e["hp"] / e["max_hp"])
        c.create_rectangle(bar_x, bar_y, bar_x + bar_w, bar_y + bar_h,
                           fill="#0b121e", outline="#444444")
        c.create_rectangle(bar_x, bar_y, bar_x + int(bar_w * hp_ratio), bar_y + bar_h,
                           fill=elem_col, outline="")
        c.create_text(bar_x + 6, bar_y + 7, anchor="w",
                      text=f"HP: {max(0, int(e['hp']))} / {e['max_hp']}",
                      fill="#ffffff", font=("Courier", 8, "bold"))

        # Stats
        c.create_text(x, y + 96, anchor="w",
                      text=f"ATK {e['attack']}  |  DEF {e['defense']}  |  SPD {e['speed']}",
                      fill="#cbd5e1", font=("Courier", 9))

        # Burst
        c.create_text(x, y + 118, anchor="w",
                      text=f"BURST: {e['burst_name']}",
                      fill="#f59e0b", font=("Courier", 9, "bold"))

        # Lore
        lore_text = e.get("lore", e["title"])
        if len(lore_text) > 50:
            lore_text = lore_text[:48] + "…"
        c.create_text(x, y + 138, anchor="w",
                      text=lore_text,
                      fill="#94a3b8", font=("Courier", 8, "italic"))

    # --- TOP LEFT: PETRA DATA ---
    def _draw_top_left_petra(self, c):
        x, y = 32, 28

        c.create_text(x, y + 10, anchor="w",
                      text="🌿 INFIRMARY REST SANCTUARY",
                      fill="#4ade80", font=("Courier", 9, "bold"))

        c.create_text(x, y + 32, anchor="w",
                      text="PETRA (UNIT 017)",
                      fill="#ffffff", font=("Courier", 18, "bold"))

        c.create_text(x, y + 50, anchor="w",
                      text="★☆☆☆☆ EARTH // HEALER & APOTHECARY",
                      fill="#22c55e", font=("Courier", 10, "bold"))

        # Petra quote box
        c.create_rectangle(x, y + 65, x + 290, y + 115,
                           fill="#0a1e14", outline="#22c55e")
        c.create_text(x + 10, y + 80, anchor="w",
                      text='"Rest here, gladiator. My herbs',
                      fill="#d1fae5", font=("Courier", 9, "italic"))
        c.create_text(x + 10, y + 95, anchor="w",
                      text='will heal your wounds."',
                      fill="#d1fae5", font=("Courier", 9, "italic"))

        c.create_text(x, y + 132, anchor="w",
                      text="RESTORES 100% FULL HP",
                      fill="#facc15", font=("Courier", 9, "bold"))

        c.create_text(x, y + 150, anchor="w",
                      text="Petra is never fought in the arena.",
                      fill="#94a3b8", font=("Courier", 8))

    # --- BOTTOM LEFT: PLAYER DATA (box area: 20-231 x, 252-431 y) ---
    def _draw_bottom_left_player(self, c):
        x, y = 28, 260
        p = self.player

        c.create_text(x, y + 10, anchor="w",
                      text="🛡️ GLADIATOR // YOU",
                      fill="#38bdf8", font=("Courier", 9, "bold"))

        # HP Bar
        bar_x, bar_y, bar_w, bar_h = x, y + 22, 196, 12
        hp_ratio = max(0.0, p.hp / p.max_hp)
        hp_col = "#22c55e" if hp_ratio > 0.5 else ("#facc15" if hp_ratio > 0.25 else "#ef4444")
        c.create_rectangle(bar_x, bar_y, bar_x + bar_w, bar_y + bar_h,
                           fill="#0b121e", outline="#444444")
        c.create_rectangle(bar_x, bar_y, bar_x + int(bar_w * hp_ratio), bar_y + bar_h,
                           fill=hp_col, outline="")
        c.create_text(bar_x + 4, bar_y + 6, anchor="w",
                      text=f"HP: {max(0, int(p.hp))} / {p.max_hp}",
                      fill="#ffffff", font=("Courier", 8, "bold"))

        # Burst Gauge
        by = y + 48
        burst_col = "#f59e0b" if p.burst_gauge >= 100 else "#38bdf8"
        burst_label = f"BURST: {p.burst_gauge}% {'[READY!]' if p.burst_gauge >= 100 else ''}"
        c.create_text(x, by, anchor="w",
                      text=burst_label,
                      fill=burst_col, font=("Courier", 8, "bold"))

        bg_x, bg_y, bg_w, bg_h = x, by + 6, 196, 8
        c.create_rectangle(bg_x, bg_y, bg_x + bg_w, bg_y + bg_h,
                           fill="#0b121e", outline="#444444")
        c.create_rectangle(bg_x, bg_y, bg_x + int(bg_w * (p.burst_gauge / 100)), bg_y + bg_h,
                           fill=burst_col, outline="")

        # Core Stats
        c.create_text(x, y + 78, anchor="w",
                      text=f"ATK: {p.attack}  DEF: {p.defense}",
                      fill="#cbd5e1", font=("Courier", 9))
        c.create_text(x, y + 96, anchor="w",
                      text=f"SPD: {p.speed}  GOLD: {p.gold}",
                      fill="#cbd5e1", font=("Courier", 9))

        # Progress
        c.create_text(x, y + 118, anchor="w",
                      text=f"BOUTS WON: {self.fight_idx}/10",
                      fill="#facc15", font=("Courier", 9, "bold"))

        if self.guarding:
            c.create_text(x, y + 138, anchor="w",
                          text="[DEFENSE GUARD ACTIVE]",
                          fill="#38bdf8", font=("Courier", 8, "bold"))

    # --- BOTTOM CENTER: BATTLE ACTIONS (box area: 252-467 x, 275-431 y) ---
    def _draw_bottom_center_battle(self, c):
        bx, bw = 262, 196

        # Attack
        c.create_rectangle(bx, 282, bx + bw, 318, fill="#0e1626", outline="#00ffcc")
        c.create_text(bx + bw // 2, 294, text="[1] ATTACK",
                      fill="#00ffcc", font=("Courier", 10, "bold"))
        c.create_text(bx + bw // 2, 310, text="Strike enemy (+25% Burst)",
                      fill="#94a3b8", font=("Courier", 7))

        # Defend
        c.create_rectangle(bx, 326, bx + bw, 362, fill="#0e1626", outline="#38bdf8")
        c.create_text(bx + bw // 2, 338, text="[2] DEFEND",
                      fill="#38bdf8", font=("Courier", 10, "bold"))
        c.create_text(bx + bw // 2, 354, text="Guard (50% DMG, +15% Burst)",
                      fill="#94a3b8", font=("Courier", 7))

        # Burst Heal
        burst_col = "#f59e0b" if self.player.burst_gauge >= 100 else "#475569"
        c.create_rectangle(bx, 370, bx + bw, 418, fill="#0e1626", outline=burst_col)
        c.create_text(bx + bw // 2, 386, text="[3] BURST HEAL ⚡",
                      fill=burst_col, font=("Courier", 10, "bold"))
        c.create_text(bx + bw // 2, 404, text="2.2x DMG + Heals 250 HP!",
                      fill="#94a3b8" if self.player.burst_gauge >= 100 else "#475569",
                      font=("Courier", 7))

    # --- BOTTOM CENTER: INFIRMARY ACTION ---
    def _draw_bottom_center_infirmary(self, c):
        bx, bw = 262, 196
        c.create_rectangle(bx, 320, bx + bw, 376, fill="#0e1626", outline="#4ade80", width=2)
        c.create_text(bx + bw // 2, 340, text="[1] REST & RECOVER",
                      fill="#4ade80", font=("Courier", 10, "bold"))
        c.create_text(bx + bw // 2, 358, text="Heal 100% HP & Enter Arena",
                      fill="#94a3b8", font=("Courier", 7))

    # --- BOTTOM RIGHT: LOG (box area: 488-699 x, 252-431 y) ---
    def _draw_bottom_right_log(self, c):
        x, y = 496, 260
        c.create_text(x, y + 10, anchor="w",
                      text="📜 ARENA LOG",
                      fill="#94a3b8", font=("Courier", 9, "bold"))

        # We show the last few log lines from the Text widget
        try:
            self.log_box.config(state="normal")
            content = self.log_box.get("1.0", "end").strip().split("\n")
            self.log_box.config(state="disabled")
            recent = content[-5:] if len(content) >= 5 else content
            for i, line in enumerate(recent):
                text = line[:28] + "…" if len(line) > 28 else line
                c.create_text(x, y + 30 + i * 16, anchor="w",
                              text=text,
                              fill="#cbd5e1", font=("Courier", 7))
        except Exception:
            pass

    def update_status(self):
        p = self.player
        round_display = f"Bout {min(self.fight_idx + 1, 10)}/10"
        self.status.config(
            text=f"GAUNTLET: {round_display}  |  "
                 f"HP: {max(0, int(p.hp))}/{p.max_hp}  |  "
                 f"BURST: {p.burst_gauge}%  |  "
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
        self.say("Survive 10 grueling bouts. Every 3 fights, rest with Petra.")
        self.say("Burst heals you for 250 HP and deals 2.2x damage!")
        self.say("Conquer the sands and defeat Queen Qin!\n")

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
        self.say(f"{self.enemy['name']} ({self.enemy['stars']}★ {self.enemy['element']} {self.enemy['role']}) enters!")
        self.say(f"HP {self.enemy['hp']} | ATK {self.enemy['attack']} | DEF {self.enemy['defense']}\n")

        self.fight_menu()

    def fight_menu(self):
        self.draw_arena_scene(self.enemy, is_healer=False)
        self.update_status()

        choices = [
            ("Attack", lambda: self.combat_action("attack")),
            ("Defend", lambda: self.combat_action("defend")),
        ]

        # Burst option available if gauge is full (100%)
        if self.player.burst_gauge >= 100:
            choices.append(("💥 BURST HEAL (100%)", lambda: self.combat_action("burst")))

        self.set_choices(choices)

    def combat_action(self, action):
        p, e = self.player, self.enemy
        self.guarding = False

        if action == "attack":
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
            if p.burst_gauge < 100:
                return
            p.burst_gauge = 0
            dmg = int(p.attack * 2.2)
            e["hp"] -= dmg

            # Burst heals player for 250 HP
            heal_amt = 250
            actual_heal = min(heal_amt, p.max_hp - p.hp)
            p.hp += actual_heal

            self.say(f"💥 CHALLENGER BURST: SEISMIC BLOW for {dmg} DMG!")
            if actual_heal > 0:
                self.say(f"✨ Burst Vitality: Restored +{actual_heal} HP!")

        elif action == "defend":
            self.guarding = True
            p.burst_gauge = min(100, p.burst_gauge + 15)
            self.say("🛡️ Iron guard: damage halved, burst +15%!")

        # Check enemy defeat
        if e["hp"] <= 0:
            return self.win_bout()

        # Enemy turn
        self.enemy_turn()

    def enemy_turn(self):
        p, e = self.player, self.enemy
        self.enemy_turns += 1

        if self.enemy_turns % 4 == 0:
            raw_dmg = int(e["attack"] * 1.6)
            dmg = max(40, int(raw_dmg - p.defense * 0.35))
            if self.guarding:
                dmg //= 2
            p.hp -= dmg
            p.burst_gauge = min(100, p.burst_gauge + 20)
            self.say(f"⚡ {e['name']} BURST: [{e['burst_name']}] for {dmg}!")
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
        self.say(f"\n🎉 VICTORY! Defeated {e['name']}! (+{bounty} Gold)\n")

        self.fight_idx += 1

        if self.fight_idx >= len(GAUNTLET_FIGHTS):
            return self.victory()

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
        self.say(f"\n=== 🌿 INFIRMARY (REST STOP {stop_num}/3) ===")
        self.say('Petra: "Rest here, gladiator. My roots will mend you."')

        self.set_choices([
            ("Rest & Heal", self.heal_at_infirmary),
            ("Return to Arena", self.start_current_fight)
        ])

    def heal_at_infirmary(self):
        p = self.player
        healed = p.full_restore()
        self.say(f"✨ Petra restores {healed} HP! Full HP!")
        self.say("Your vigor is restored. The crowd awaits!")
        self.update_status()
        self.set_choices([("Enter Next Bout", self.start_current_fight)])

    # ---------- Game Over / Victory ----------
    def game_over(self):
        self.update_status()
        self.say("\n💀 YOU COLLAPSE UPON THE ARENA SANDS... GAME OVER.")
        self.say(f"Survived {self.player.bouts_won} bouts, earned {self.player.gold} gold.")
        self.set_choices([
            ("Restart Gauntlet", self.new_game),
            ("Quit", self.root.destroy)
        ])

    def victory(self):
        self.update_status()
        p = self.player
        final_score = p.gold + p.hp
        self.say("\n🏆 SUPREME ARENA CHAMPION!")
        self.say("You defeated Queen Qin and conquered all 10 bouts!")
        self.say(f"Gold: {p.gold} | HP: {p.hp} | Score: {final_score}")
        self.set_choices([
            ("Play Again", self.new_game),
            ("Quit", self.root.destroy)
        ])


if __name__ == "__main__":
    window = tk.Tk()
    app = GladiatorsArena(window)
    window.mainloop()
