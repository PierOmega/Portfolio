import pygame
import random
import time
import os

# --- INIZIALIZZAZIONE ---
pygame.init()
WIDTH, HEIGHT = 800, 480
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("Narm Wars")
clock = pygame.time.Clock()
font_sm = pygame.font.SysFont("Arial", 14)
font = pygame.font.SysFont("Arial", 16)
font_bold = pygame.font.SysFont("Arial", 18, bold=True)
font_lg = pygame.font.SysFont("Arial", 42, bold=True)

# Percorso cartella assets
ASSETS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")

# --- COLORI ELEMENTI ---
ELEMENT_COLORS = {
    "fire":  (239, 68, 68),    # Rosso fuoco
    "water": (59, 130, 246),   # Blu acqua
    "earth": (34, 197, 94),    # Verde terra
    "light": (234, 179, 8),    # Giallo / Oro luce
    "dark":  (168, 85, 247)    # Viola oscurità
}

# Vantaggi elementali: (attaccante, difensore) -> moltiplicatore danno
ELEMENT_ADVANTAGE = {
    ("earth", "water"): 1.3,
    ("water", "fire"): 1.3,
    ("fire", "light"): 1.3,
    ("light", "dark"): 1.3,
    ("dark", "earth"): 1.3,
    ("dark", "light"): 0.8,
    ("earth", "dark"): 0.8,
    ("water", "earth"): 0.8,
    ("fire", "water"): 0.8,
    ("light", "fire"): 0.8
}

def get_damage_multiplier(atk_elem, def_elem):
    if not atk_elem or not def_elem:
        return 1.0
    return ELEMENT_ADVANTAGE.get((atk_elem, def_elem), 1.0)

# --- DATABASE UNITÀ (da units.json) ---
UNIT_DB = {
    "Marin": {
        "file": "unit_027.png",
        "element": "water",
        "role": "Support",
        "stars": 2,
        "rarity": "2★ Comune",
        "hp": 90,
        "dmg": 14,
        "spd": 1.6,
        "range": 45,
        "cost": 25,
        "weight": 35
    },
    "Pyra": {
        "file": "unit_033.png",
        "element": "fire",
        "role": "Healer",
        "stars": 2,
        "rarity": "2★ Comune",
        "hp": 80,
        "dmg": 16,
        "spd": 1.5,
        "range": 50,
        "cost": 30,
        "weight": 30
    },
    "Corwin": {
        "file": "unit_029.png",
        "element": "light",
        "role": "Support",
        "stars": 2,
        "rarity": "2★ Comune",
        "hp": 110,
        "dmg": 13,
        "spd": 1.4,
        "range": 40,
        "cost": 35,
        "weight": 25
    },
    "Kindra": {
        "file": "unit_026_evo.png",
        "element": "fire",
        "role": "Support",
        "stars": 3,
        "rarity": "3★ Raro",
        "hp": 150,
        "dmg": 24,
        "spd": 1.8,
        "range": 60,
        "cost": 75,
        "weight": 16
    },
    "Morvane": {
        "file": "unit_032.png",
        "element": "dark",
        "role": "Support",
        "stars": 3,
        "rarity": "3★ Raro",
        "hp": 140,
        "dmg": 26,
        "spd": 1.7,
        "range": 80,
        "cost": 85,
        "weight": 15
    },
    "Nausicaa": {
        "file": "unit_045.png",
        "element": "earth",
        "role": "Attacker",
        "stars": 3,
        "rarity": "3★ Raro",
        "hp": 180,
        "dmg": 30,
        "spd": 1.4,
        "range": 45,
        "cost": 95,
        "weight": 13
    },
    "Rebecka": {
        "file": "unit_046.png",
        "element": "earth",
        "role": "Attacker",
        "stars": 3,
        "rarity": "3★ Raro",
        "hp": 160,
        "dmg": 36,
        "spd": 2.1,
        "range": 40,
        "cost": 115,
        "weight": 10
    },
    "Thessaly": {
        "file": "unit_030.png",
        "element": "light",
        "role": "Support",
        "stars": 4,
        "rarity": "4★ Epico",
        "hp": 240,
        "dmg": 42,
        "spd": 1.5,
        "range": 120,
        "cost": 180,
        "weight": 6
    },
    "Aval": {
        "file": "unit_057.png",
        "element": "water",
        "role": "Attacker",
        "stars": 4,
        "rarity": "4★ Epico",
        "hp": 290,
        "dmg": 48,
        "spd": 1.6,
        "range": 55,
        "cost": 220,
        "weight": 5
    },
    "Dlaur": {
        "file": "unit_050.png",
        "element": "dark",
        "role": "Attacker",
        "stars": 4,
        "rarity": "4★ Epico",
        "hp": 350,
        "dmg": 65,
        "spd": 1.3,
        "range": 50,
        "cost": 270,
        "weight": 4
    }
}

# Roster divisi per fazione:
# Giocatore: Corwin (29), Morvane (32), Pyra (33), Nausicaa (45), Aval (57)
PLAYER_UNITS = ["Pyra", "Corwin", "Morvane", "Nausicaa", "Aval"]
# Nemico: Kindra (26_evo), Marin (27), Thessaly (30), Rebecka (46), Dlaur (50)
ENEMY_UNITS = ["Marin", "Kindra", "Rebecka", "Thessaly", "Dlaur"]

# --- CARICAMENTO SPRITE DELLE UNITÀ ---
# Le unità del giocatore guardano a DESTRA (flip_h = True).
# Le unità dei nemici guardano a SINISTRA (originale).
UNIT_SPRITES = {"player": {}, "enemy": {}}
SPRITE_SIZE = (50, 50)

for name in PLAYER_UNITS:
    info = UNIT_DB[name]
    img_path = os.path.join(ASSETS_DIR, info["file"])
    if os.path.exists(img_path):
        raw_surf = pygame.image.load(img_path).convert_alpha()
        scaled_surf = pygame.transform.scale(raw_surf, SPRITE_SIZE)
    else:
        scaled_surf = pygame.Surface(SPRITE_SIZE, pygame.SRCALPHA)
        color = ELEMENT_COLORS.get(info["element"], (200, 200, 200))
        pygame.draw.circle(scaled_surf, color, (SPRITE_SIZE[0]//2, SPRITE_SIZE[1]//2), SPRITE_SIZE[0]//2 - 2)
    # Giocatore: guarda a DESTRA
    UNIT_SPRITES["player"][name] = pygame.transform.flip(scaled_surf, True, False)

for name in ENEMY_UNITS:
    info = UNIT_DB[name]
    img_path = os.path.join(ASSETS_DIR, info["file"])
    if os.path.exists(img_path):
        raw_surf = pygame.image.load(img_path).convert_alpha()
        scaled_surf = pygame.transform.scale(raw_surf, SPRITE_SIZE)
    else:
        scaled_surf = pygame.Surface(SPRITE_SIZE, pygame.SRCALPHA)
        color = ELEMENT_COLORS.get(info["element"], (200, 200, 200))
        pygame.draw.circle(scaled_surf, color, (SPRITE_SIZE[0]//2, SPRITE_SIZE[1]//2), SPRITE_SIZE[0]//2 - 2)
    # Nemico: guarda a SINISTRA
    UNIT_SPRITES["enemy"][name] = scaled_surf

# Sprite Basi
def create_base_sprite(color, is_player):
    surf = pygame.Surface((64, 100), pygame.SRCALPHA)
    # Torre stilizzata
    pygame.draw.rect(surf, (30, 41, 59), (4, 4, 56, 92), border_radius=4)
    pygame.draw.rect(surf, color, (12, 10, 40, 45), border_radius=3)
    pygame.draw.rect(surf, (15, 23, 42), (8, 60, 48, 36))
    # Merli
    for i in range(3):
        pygame.draw.rect(surf, color, (8 + i*18, 2, 10, 8))
    # Bordo
    pygame.draw.rect(surf, (255, 255, 255), (2, 2, 60, 96), 2, border_radius=4)
    return surf

BASE_IMAGES = {
    "player": create_base_sprite((0, 255, 204), True),   # Neon Cyan
    "enemy":  create_base_sprite((255, 0, 127), False)   # Neon Magenta
}

# --- CLASSI ---
class Base(pygame.sprite.Sprite):
    def __init__(self, is_player):
        super().__init__()
        self.is_player = is_player
        self.hp = 1200
        self.max_hp = 1200
        self.element = None # Le basi non hanno elemento
        self.image = BASE_IMAGES["player"] if is_player else BASE_IMAGES["enemy"]
        self.rect = self.image.get_rect()
        self.rect.x = 20 if is_player else WIDTH - 84
        self.rect.y = HEIGHT - 120

    def draw(self, surface):
        surface.blit(self.image, self.rect)
        # Barra HP base
        hp_ratio = max(self.hp / self.max_hp, 0)
        bar_w = self.rect.width
        bg_col = (40, 10, 20)
        fill_col = (0, 255, 204) if self.is_player else (255, 0, 127)
        pygame.draw.rect(surface, bg_col, (self.rect.x, self.rect.y - 14, bar_w, 8), border_radius=2)
        pygame.draw.rect(surface, fill_col, (self.rect.x, self.rect.y - 14, int(bar_w * hp_ratio), 8), border_radius=2)
        pygame.draw.rect(surface, (255, 255, 255), (self.rect.x, self.rect.y - 14, bar_w, 8), 1, border_radius=2)

class Unit(pygame.sprite.Sprite):
    def __init__(self, name, is_player):
        super().__init__()
        self.name = name
        self.is_player = is_player

        data = UNIT_DB[name]
        self.element = data["element"]
        self.hp = data["hp"]
        self.max_hp = data["hp"]
        self.dmg = data["dmg"]
        self.spd = data["spd"] if is_player else -data["spd"]
        self.range = data["range"]
        self.atk_cooldown = 1.0

        # Sprite orientato correttamente:
        # Destra per il giocatore, Sinistra per il nemico
        faction_key = "player" if is_player else "enemy"
        self.image = UNIT_SPRITES[faction_key][name].copy()
        self.rect = self.image.get_rect()

        # Spawn point vicino alle basi
        self.rect.x = 84 if is_player else WIDTH - 84 - self.rect.width
        self.rect.y = HEIGHT - 20 - self.rect.height

        self.last_attack = time.time()
        self.is_dead = False
        self.flash_timer = 0

    def update(self, enemies, enemy_base):
        if self.is_dead:
            return

        target = None
        min_dist = float('inf')

        # 1. Trova l'unità nemica più vicina
        for e in enemies:
            if self.is_player:
                dist = e.rect.left - self.rect.right
            else:
                dist = self.rect.left - e.rect.right

            if 0 <= dist < min_dist:
                min_dist = dist
                target = e

        # 2. Se non ci sono unità nel range, punta alla base nemica
        if target is None:
            if self.is_player:
                dist_to_base = enemy_base.rect.left - self.rect.right
            else:
                dist_to_base = self.rect.left - enemy_base.rect.right

            if dist_to_base < min_dist:
                min_dist = dist_to_base
                target = enemy_base

        # 3. Logica di attacco o movimento
        if target and min_dist <= self.range:
            now = time.time()
            if now - self.last_attack >= self.atk_cooldown:
                # Calcola moltiplicatore elementale
                target_elem = getattr(target, 'element', None)
                multiplier = get_damage_multiplier(self.element, target_elem)
                actual_dmg = self.dmg * multiplier
                target.hp -= actual_dmg
                self.last_attack = now
                self.flash_timer = now
        else:
            self.rect.x += self.spd

        if self.hp <= 0:
            self.is_dead = True

    def draw(self, surface):
        surface.blit(self.image, self.rect)

        # Flash bianco all'attacco
        if time.time() - self.flash_timer < 0.12:
            flash = self.image.copy()
            flash.fill((255, 255, 255, 140), special_flags=pygame.BLEND_RGBA_ADD)
            surface.blit(flash, self.rect)

        # Barra HP
        hp_ratio = max(self.hp / self.max_hp, 0)
        bar_color = (0, 255, 180) if self.is_player else (255, 80, 80)
        pygame.draw.rect(surface, (20, 20, 20), (self.rect.x, self.rect.y - 7, self.rect.width, 4))
        pygame.draw.rect(surface, bar_color, (self.rect.x, self.rect.y - 7, int(self.rect.width * hp_ratio), 4))

        # Indicatore pallino elemento
        elem_color = ELEMENT_COLORS.get(self.element, (255, 255, 255))
        pygame.draw.circle(surface, elem_color, (self.rect.x + (4 if self.is_player else self.rect.width - 4), self.rect.y - 5), 3)

# --- FUNZIONI UI ---
def draw_text_shaded(surface, text, font_obj, color, x, y):
    shadow = font_obj.render(text, True, (0, 0, 0))
    txt = font_obj.render(text, True, color)
    surface.blit(shadow, (x+1, y+1))
    surface.blit(txt, (x, y))

# --- GIOCO PRINCIPALE ---
def main():
    player_base = Base(is_player=True)
    enemy_base = Base(is_player=False)

    player_units = []
    enemy_units = []

    money = 150
    gacha_cost = 90
    # Iniziamo con 2 unità del giocatore (Pyra e Corwin)
    unlocked_units = ["Pyra", "Corwin"]
    last_gacha_pull = ""
    gacha_msg_timer = 0

    enemy_spawn_timer = time.time()
    AI_DIFFICULTY = 4.0
    start_time = time.time()

    running = True
    while running:
        # Sfondo Retro Arcade Cielo
        screen.fill((15, 23, 42)) # Slate dark
        # Griglia retro
        for gx in range(0, WIDTH, 40):
            pygame.draw.line(screen, (24, 34, 58), (gx, 130), (gx, HEIGHT-20), 1)

        # Terreno
        pygame.draw.rect(screen, (34, 197, 94), (0, HEIGHT-20, WIDTH, 20))
        pygame.draw.line(screen, (0, 255, 204), (0, HEIGHT-20), (WIDTH, HEIGHT-20), 2)

        # Area UI Superiore
        pygame.draw.rect(screen, (9, 14, 26), (0, 0, WIDTH, 130))
        pygame.draw.line(screen, (0, 255, 204), (0, 130), (WIDTH, 130), 2)

        money += 0.35 # Monete al secondo

        mouse_pos = pygame.mouse.get_pos()
        clicked = False

        # Gestione Eventi
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False

            if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
                clicked = True

            if event.type == pygame.KEYDOWN:
                # Deploy tramite numeri (1..9, 0 per la 10ª)
                for i in range(len(unlocked_units)):
                    key_code = getattr(pygame, f"K_{i+1}") if i < 9 else pygame.K_0
                    if event.key == key_code:
                        u_name = unlocked_units[i]
                        cost = UNIT_DB[u_name]["cost"]
                        if money >= cost:
                            money -= cost
                            player_units.append(Unit(u_name, True))

                # GACHA pull tramite tasto G (solo unità del giocatore)
                if event.key == pygame.K_g and money >= gacha_cost:
                    money -= gacha_cost
                    choices = PLAYER_UNITS
                    weights = [UNIT_DB[u]["weight"] for u in choices]
                    pulled = random.choices(choices, weights=weights, k=1)[0]
                    gacha_msg_timer = time.time()

                    if pulled not in unlocked_units:
                        unlocked_units.append(pulled)
                        unlocked_units.sort(key=lambda u: UNIT_DB[u]["cost"])
                        elem_str = UNIT_DB[pulled]["element"].upper()
                        last_gacha_pull = f"NUOVO! Sbloccato: {pulled} ({UNIT_DB[pulled]['rarity']} - {elem_str})"
                    else:
                        refund = 45
                        money += refund
                        last_gacha_pull = f"Duplicato: {pulled}! +{refund} Monete bonus."

        # Click sul pulsante GACHA in UI
        gacha_btn_rect = pygame.Rect(10, 32, 175, 24)
        if clicked and gacha_btn_rect.collidepoint(mouse_pos) and money >= gacha_cost:
            money -= gacha_cost
            choices = PLAYER_UNITS
            weights = [UNIT_DB[u]["weight"] for u in choices]
            pulled = random.choices(choices, weights=weights, k=1)[0]
            gacha_msg_timer = time.time()

            if pulled not in unlocked_units:
                unlocked_units.append(pulled)
                unlocked_units.sort(key=lambda u: UNIT_DB[u]["cost"])
                elem_str = UNIT_DB[pulled]["element"].upper()
                last_gacha_pull = f"NUOVO! {pulled} ({UNIT_DB[pulled]['rarity']} - {elem_str})"
            else:
                refund = 45
                money += refund
                last_gacha_pull = f"Duplicato: {pulled}! +{refund} Monete bonus."

        # AI Nemica (solo unità dei nemici)
        now = time.time()
        if now - enemy_spawn_timer > AI_DIFFICULTY:
            elapsed = now - start_time
            pool = ["Marin", "Kindra"]
            if elapsed > 20: pool.append("Rebecka")
            if elapsed > 50: pool.append("Thessaly")
            if elapsed > 80: pool.append("Dlaur")

            enemy_units.append(Unit(random.choice(pool), False))
            enemy_spawn_timer = now
            AI_DIFFICULTY = max(1.8, AI_DIFFICULTY - 0.04)

        # Aggiornamento Unità Giocatore
        for u in player_units[:]:
            u.update(enemy_units, enemy_base)
            if u.is_dead:
                player_units.remove(u)

        # Aggiornamento Unità Nemico
        for u in enemy_units[:]:
            u.update(player_units, player_base)
            if u.is_dead:
                enemy_units.remove(u)
                money += UNIT_DB[u.name]["cost"] * 0.45 # Ricompensa uccisione

        # Disegno Basi e Unità
        player_base.draw(screen)
        enemy_base.draw(screen)

        for u in player_units + enemy_units:
            u.draw(screen)

        # --- DISEGNO UI SUPERIORE ---
        # Monete
        draw_text_shaded(screen, f"MONETE: {int(money)} 💰", font_bold, (255, 230, 0), 10, 8)
        draw_text_shaded(screen, "VITTORIA: Distruggi la base nemica!", font_sm, (148, 163, 184), 450, 10)

        # Pulsante Gacha
        gacha_bg = (30, 41, 59) if money < gacha_cost else (234, 179, 8)
        gacha_txt_col = (100, 116, 139) if money < gacha_cost else (15, 23, 42)
        pygame.draw.rect(screen, gacha_bg, gacha_btn_rect, border_radius=4)
        pygame.draw.rect(screen, (255, 255, 255), gacha_btn_rect, 1, border_radius=4)
        gacha_label = font_sm.render(f"🎰 [G] GACHA ({gacha_cost} M)", True, gacha_txt_col)
        screen.blit(gacha_label, (gacha_btn_rect.x + 8, gacha_btn_rect.y + 3))

        # Messaggio ultimo pull
        if last_gacha_pull and (now - gacha_msg_timer < 4.0):
            msg_col = (0, 255, 150) if "NUOVO" in last_gacha_pull else (200, 200, 200)
            draw_text_shaded(screen, last_gacha_pull, font_sm, msg_col, 200, 36)

        # Barra Unità Sbloccate (con click o tastiera)
        y_troops = 65
        draw_text_shaded(screen, "SCHIERA TRUPPE (Clicca o premi numero):", font_sm, (148, 163, 184), 10, y_troops)

        x_offset = 10
        btn_width = 72
        btn_height = 42

        for i, u_name in enumerate(unlocked_units):
            info = UNIT_DB[u_name]
            cost = info["cost"]
            elem = info["element"]
            elem_color = ELEMENT_COLORS.get(elem, (255, 255, 255))
            can_afford = money >= cost

            btn_rect = pygame.Rect(x_offset, y_troops + 18, btn_width, btn_height)

            # Controllo click su pulsante truppa
            if clicked and btn_rect.collidepoint(mouse_pos) and can_afford:
                money -= cost
                player_units.append(Unit(u_name, True))

            # Disegno card unità
            card_bg = (18, 25, 42) if can_afford else (12, 16, 26)
            pygame.draw.rect(screen, card_bg, btn_rect, border_radius=3)
            pygame.draw.rect(screen, elem_color if can_afford else (60, 60, 60), btn_rect, 1, border_radius=3)

            # Mini icona dell'unità (girata a destra per il giocatore)
            icon = pygame.transform.scale(UNIT_SPRITES["player"][u_name], (24, 24))
            screen.blit(icon, (x_offset + 3, y_troops + 20))

            # Testo tasto e costo
            key_str = f"[{i+1 if i < 9 else 0}]"
            draw_text_shaded(screen, key_str, font_sm, (0, 255, 204) if can_afford else (100, 100, 100), x_offset + 32, y_troops + 20)
            draw_text_shaded(screen, f"{cost}M", font_sm, (255, 230, 0) if can_afford else (100, 100, 100), x_offset + 32, y_troops + 38)

            # Nome e elemento piccolo
            name_label = font_sm.render(u_name[:6], True, elem_color if can_afford else (90, 90, 90))
            screen.blit(name_label, (x_offset + 3, y_troops + 44))

            x_offset += btn_width + 6
            if x_offset + btn_width > WIDTH:
                break

        # Schermata Finale (Game Over)
        game_over_text = None
        game_over_color = (0, 255, 204)
        if enemy_base.hp <= 0:
            game_over_text = "VITTORIA!"
            game_over_color = (0, 255, 204)
        elif player_base.hp <= 0:
            game_over_text = "BASE DISTRUTTA! SCONFITTA"
            game_over_color = (255, 0, 127)

        if game_over_text:
            s = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
            s.fill((0, 0, 0, 180))
            screen.blit(s, (0, 0))
            txt_surf = font_lg.render(game_over_text, True, game_over_color)
            screen.blit(txt_surf, (WIDTH//2 - txt_surf.get_width()//2, HEIGHT//2 - 40))
            sub_surf = font.render("Riavvia per giocare ancora", True, (255, 255, 255))
            screen.blit(sub_surf, (WIDTH//2 - sub_surf.get_width()//2, HEIGHT//2 + 30))
            pygame.display.flip()
            time.sleep(3.5)
            running = False

        pygame.display.flip()
        clock.tick(60)

    pygame.quit()

if __name__ == "__main__":
    main()
