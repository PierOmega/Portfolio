#!/usr/bin/env Rscript
# ==============================================================================
# MARKOV CRYPT // STOCHASTIC DUNGEON ROGUELIKE
# Engineered for RStudio & Terminal R (v4.0+)
# Pure Base R - Zero External Dependencies Required
#
# A turn-based roguelike where dungeon topology, room hazards, and enemy AI
# are driven by discrete-time Markov chain transition matrices.
# ==============================================================================

ESC   <- "\033["
RESET <- paste0(ESC, "0m")
BOLD  <- paste0(ESC, "1m")
DIM   <- paste0(ESC, "2m")
RED   <- paste0(ESC, "31m")
GREEN <- paste0(ESC, "32m")
YEL   <- paste0(ESC, "33m")
BLUE  <- paste0(ESC, "34m")
MAG   <- paste0(ESC, "35m")
CYAN  <- paste0(ESC, "36m")
WHITE <- paste0(ESC, "37m")

clear_screen <- function() {
  cat("\014")
  cat(paste0(ESC, "2J", ESC, "H"))
}

# --- MARKOV TRANSITION MATRICES ---
# Room Types: 1=Entrance, 2=Corridor, 3=CryptChamber, 4=Shrine, 5=TreasureVault, 6=BossSanctum
ROOM_NAMES <- c("Entrance Gate", "Gloomy Corridor", "Crypt Chamber", "Forgotten Shrine", "Treasure Vault", "Boss Sanctum")

# Row = Current State, Column = Next State Probability
TRANS_MATRIX_ROOMS <- matrix(c(
  0.10, 0.60, 0.20, 0.05, 0.05, 0.00,  # From Entrance
  0.05, 0.30, 0.40, 0.15, 0.08, 0.02,  # From Corridor
  0.00, 0.35, 0.30, 0.15, 0.12, 0.08,  # From Crypt
  0.05, 0.40, 0.25, 0.10, 0.15, 0.05,  # From Shrine
  0.00, 0.50, 0.30, 0.05, 0.05, 0.10,  # From Vault
  0.00, 0.10, 0.20, 0.10, 0.20, 0.40   # From Boss Sanctum
), nrow = 6, byrow = TRUE)

# Monster AI States: 1=Stalk, 2=Strike, 3=HeavyAttack, 4=Defend, 5=CastCurse
AI_STATES <- c("Stalking", "Light Strike", "Crushing Blow", "Defensive Stance", "Dark Hex")
TRANS_MATRIX_AI <- matrix(c(
  0.20, 0.50, 0.15, 0.10, 0.05,  # From Stalking
  0.25, 0.30, 0.25, 0.10, 0.10,  # From Light Strike
  0.40, 0.10, 0.10, 0.30, 0.10,  # From Crushing Blow (Fatigued)
  0.30, 0.40, 0.20, 0.05, 0.05,  # From Defending
  0.20, 0.30, 0.20, 0.20, 0.10   # From Dark Hex
), nrow = 5, byrow = TRUE)

# Sample next state from Markov Transition Matrix
markov_transition <- function(current_state, trans_matrix) {
  probs <- trans_matrix[current_state, ]
  sample(seq_along(probs), size = 1, prob = probs)
}

# Procedural Markov Room Description Generator
generate_room_lore <- function(room_type) {
  prefixes <- c("You step into a", "The iron door opens to a", "Dust billows as you enter a", "Torchlight flickers in this")
  atmospheres <- switch(room_type,
    "1" = "breezy archway echoing with distant whispers of previous adventurers.",
    "2" = "narrow damp corridor lined with broken sconces and mossy paving stones.",
    "3" = "vaulted crypt chamber filled with ornate stone sarcophagi and cold dread.",
    "4" = "serene forgotten shrine bathed in a faint ultraviolet spectral aura.",
    "5" = "glittering vault where broken urns reveal hoards of ancient gold coins.",
    "6" = "terrifying obsidian sanctum where dark runes pulsate on the blood-stained floor."
  )
  paste(sample(prefixes, 1), atmospheres)
}

# Generate 2D ASCII Dungeon Map for the current room
generate_dungeon_room <- function(room_type, width = 21, height = 9) {
  grid <- matrix(".", nrow = height, ncol = width)
  # Outer walls
  grid[1, ] <- "#"
  grid[height, ] <- "#"
  grid[, 1] <- "#"
  grid[, width] <- "#"

  # Internal pillars / obstacles based on room type
  if (room_type %in% c(3, 6)) {
    # Crypt / Boss Pillars
    grid[3, c(5, 17)] <- "O"
    grid[7, c(5, 17)] <- "O"
  } else if (room_type == 4) {
    # Shrine Altar in center
    grid[5, 11] <- "T"
  }

  # Doors
  grid[1, round(width / 2)] <- "+"
  grid[height, round(width / 2)] <- "+"
  grid[round(height / 2), width] <- ">" # Stairs down

  grid
}

# Main Game Initialization
init_player <- function() {
  list(
    hp = 100,
    max_hp = 100,
    mp = 40,
    max_mp = 40,
    atk = 18,
    def = 8,
    potions = 3,
    gold = 0,
    floor = 1,
    rooms_cleared = 0,
    current_room = 1, # Starts at Entrance
    score = 0
  )
}

spawn_enemy <- function(floor, room_type) {
  tier <- min(5, floor + ifelse(room_type == 6, 2, 0))
  names <- c("Crypt Skeleton", "Sewer Ghoul", "Narm Marauder", "Wraith Knight", "Markov Arch-Lich")
  hp_pool <- c(35, 55, 80, 115, 200)
  atk_pool <- c(10, 14, 20, 26, 38)
  def_pool <- c(4, 6, 9, 13, 18)

  list(
    name = names[tier],
    hp = hp_pool[tier],
    max_hp = hp_pool[tier],
    atk = atk_pool[tier],
    def = def_pool[tier],
    ai_state = 1, # Starts Stalking
    is_boss = (tier == 5 || room_type == 6)
  )
}

# Turn-Based Markov Combat
resolve_combat <- function(p, enemy) {
  cat(paste0(RED, BOLD, "\n  ⚔ BATTLE INITIATED: A ", enemy$name, " EMERGES FROM THE SHADOWS! ⚔\n", RESET))

  while (p$hp > 0 && enemy$hp > 0) {
    cat(paste0("\n  ", GREEN, "PLAYER HP: ", p$hp, "/", p$max_hp, " | MP: ", p$mp, "/", p$max_mp, " | POTIONS: ", p$potions, RESET, "\n"))
    cat(paste0("  ", RED, enemy$name, " HP: ", enemy$hp, "/", enemy$max_hp, " [State: ", AI_STATES[enemy$ai_state], "]", RESET, "\n"))

    cat(paste0("\n  ", BOLD, "[1] Attack (Blade)  [2] Cast Spell (15 MP)  [3] Drink Potion (+40 HP)  [4] Dodge", RESET, "\n"))
    cmd <- toupper(trimws(readline(prompt = "  Command [1-4]: ")))

    player_dmg <- 0
    player_dodging <- FALSE

    if (cmd == "1") {
      # Physical Attack
      crit <- runif(1) < 0.20
      base_dmg <- max(4, round(p$atk * runif(1, 0.85, 1.25)) - enemy$def)
      player_dmg <- if (crit) round(base_dmg * 1.8) else base_dmg
      cat(paste0(GREEN, "  > You slash with your blade for ", player_dmg, if (crit) " CRITICAL HIT!" else "", " damage!\n", RESET))
      enemy$hp <- enemy$hp - player_dmg
    } else if (cmd == "2") {
      # Magic Spell
      if (p$mp >= 15) {
        p$mp <- p$mp - 15
        spell_dmg <- round(runif(1, 28, 42))
        cat(paste0(CYAN, "  > You unleash an Arcane Burst for ", spell_dmg, " elemental damage!\n", RESET))
        enemy$hp <- enemy$hp - spell_dmg
      } else {
        cat(paste0(YEL, "  > Out of Mana! You stumble and miss your turn!\n", RESET))
      }
    } else if (cmd == "3") {
      # Potion
      if (p$potions > 0) {
        p$potions <- p$potions - 1
        healed <- min(p$max_hp - p$hp, 40)
        p$hp <- p$hp + healed
        cat(paste0(GREEN, "  > You quaff a Crimson Potion, restoring ", healed, " HP!\n", RESET))
      } else {
        cat(paste0(RED, "  > No potions remaining!\n", RESET))
      }
    } else if (cmd == "4") {
      player_dodging <- TRUE
      cat(paste0(BLUE, "  > You enter an evasive dodge stance!\n", RESET))
    }

    if (enemy$hp <= 0) break

    # Enemy Markov AI Turn
    enemy$ai_state <- markov_transition(enemy$ai_state, TRANS_MATRIX_AI)
    cat(paste0(DIM, "  [Markov AI transition -> ", AI_STATES[enemy$ai_state], "]\n", RESET))

    enemy_dmg <- 0
    if (enemy$ai_state == 1) {
      cat(paste0(MAG, "  > ", enemy$name, " circles you menacingly, studying your guard.\n", RESET))
    } else if (enemy$ai_state == 2) {
      dmg <- max(2, round(enemy$atk * 0.9) - p$def)
      enemy_dmg <- if (player_dodging) round(dmg * 0.3) else dmg
      cat(paste0(RED, "  > ", enemy$name, " strikes swiftly for ", enemy_dmg, " damage!\n", RESET))
    } else if (enemy$ai_state == 3) {
      dmg <- max(5, round(enemy$atk * 1.5) - p$def)
      enemy_dmg <- if (player_dodging) round(dmg * 0.4) else dmg
      cat(paste0(RED, BOLD, "  > ", enemy$name, " unleashes a CRUSHING BLOW for ", enemy_dmg, " damage!\n", RESET))
    } else if (enemy$ai_state == 4) {
      cat(paste0(CYAN, "  > ", enemy$name, " raises its dark shield in a defensive posture.\n", RESET))
    } else if (enemy$ai_state == 5) {
      drain <- round(runif(1, 10, 18))
      enemy_dmg <- drain
      cat(paste0(MAG, BOLD, "  > ", enemy$name, " invokes a Dark Hex! Black fire sears your soul for ", drain, " damage!\n", RESET))
    }

    p$hp <- p$hp - enemy_dmg
    Sys.sleep(0.5)
  }

  if (p$hp > 0) {
    bounty <- round(runif(1, 15, 45) * p$floor)
    p$gold <- p$gold + bounty
    p$score <- p$score + bounty * 2
    cat(paste0(GREEN, BOLD, "\n  ✔ VICTORY! You defeated ", enemy$name, "! Looted ", bounty, " gold coins.\n", RESET))
    if (runif(1) < 0.40) {
      p$potions <- p$potions + 1
      cat(paste0(CYAN, "  ✔ Found a dropped Health Potion!\n", RESET))
    }
    # Passive MP recovery
    p$mp <- min(p$max_mp, p$mp + 10)
  }

  p
}

# Main Game Loop
play_markov_roguelike <- function() {
  p <- init_player()

  while (p$hp > 0 && p$floor <= 5) {
    clear_screen()
    cat(paste0(CYAN, BOLD, "  ===============================================================\n", RESET))
    cat(paste0(CYAN, BOLD, "    MARKOV CRYPT // STOCHASTIC ROGUELIKE (FLOOR ", p$floor, " / 5)\n", RESET))
    cat(paste0(CYAN, BOLD, "  ===============================================================\n", RESET))

    room_name <- ROOM_NAMES[p$current_room]
    cat(paste0(BOLD, "  LOCATION: [Room State #", p$current_room, "] ", YEL, room_name, RESET, "\n"))
    cat(paste0(DIM, "  LORE: ", generate_room_lore(p$current_room), RESET, "\n\n"))

    # Display 2D ASCII Grid
    grid <- generate_dungeon_room(p$current_room)
    cat("  MAP VIEW:\n")
    for (r in seq_len(nrow(grid))) {
      row_str <- paste(grid[r, ], collapse = " ")
      # Highlight doors and stairs
      row_str <- gsub("#", paste0(DIM, "#", RESET), row_str)
      row_str <- gsub("\\+", paste0(YEL, "+", RESET), row_str)
      row_str <- gsub(">", paste0(CYAN, BOLD, ">", RESET), row_str)
      cat("  ", row_str, "\n")
    }

    # Status Bar
    cat(paste0("\n  ", GREEN, "HP: ", p$hp, "/", p$max_hp, RESET,
               " | ", CYAN, "MP: ", p$mp, "/", p$max_mp, RESET,
               " | ", YEL, "GOLD: ", p$gold, RESET,
               " | POTIONS: ", p$potions,
               " | ROOMS CLEARED: ", p$rooms_cleared, "\n"))

    # Display Markov Transition Table for this room
    cat(paste0("\n  ", BOLD, "[STOCHASTIC MARKOV DOORWAY PROBABILITIES]:", RESET, "\n"))
    next_probs <- TRANS_MATRIX_ROOMS[p$current_room, ]
    for (j in seq_along(next_probs)) {
      if (next_probs[j] > 0) {
        cat(sprintf("   - To %-17s : %2.0f%% chance\n", ROOM_NAMES[j], next_probs[j] * 100))
      }
    }

    # Room Encounter
    if (p$current_room != 1) { # Entrance is safe
      # Roll for encounter
      if (runif(1) < 0.65 || p$current_room == 6) {
        enemy <- spawn_enemy(p$floor, p$current_room)
        p <- resolve_combat(p, enemy)
        if (p$hp <= 0) break
      } else if (p$current_room == 4) {
        # Shrine Blessing
        p$hp <- min(p$max_hp, p$hp + 30)
        p$mp <- p$max_mp
        cat(paste0(GREEN, "\n  ✨ You pray at the shrine: Restored 30 HP and fully recharged Mana!\n", RESET))
      } else if (p$current_room == 5) {
        # Treasure chest
        chest <- round(runif(1, 40, 90))
        p$gold <- p$gold + chest
        p$score <- p$score + chest
        cat(paste0(YEL, "\n  💰 You opened a gilded sarcophagus and looted ", chest, " gold coins!\n", RESET))
      }
    }

    p$rooms_cleared <- p$rooms_cleared + 1

    # Check for Descending Stairs
    if (p$current_room == 6 || p$rooms_cleared %% 6 == 0) {
      cat(paste0(CYAN, BOLD, "\n  >>> STAIRCASE FOUND: A spiraling staircase leads to FLOOR ", p$floor + 1, "! <<<\n", RESET))
      p$floor <- p$floor + 1
      p$current_room <- 1
      p$max_hp <- p$max_hp + 15
      p$hp <- p$max_hp
      p$atk <- p$atk + 4
      cat(paste0(GREEN, "  LEVEL UP! Max HP +15, ATK +4.\n", RESET))
      cat(paste0(DIM, "  Press [ENTER] to descend...", RESET))
      readline()
      next
    }

    # Choice of movement
    cat(paste0("\n  ", BOLD, "[M] Traverse Next Markov Chamber  [P] Drink Potion  [Q] Abandon Dungeon", RESET, "\n"))
    cmd <- toupper(trimws(readline(prompt = "  Action [M/P/Q]: ")))

    if (cmd == "Q") {
      cat(paste0(RED, "\n  You fled the crypt with ", p$gold, " gold.\n", RESET))
      return(invisible(p))
    } else if (cmd == "P") {
      if (p$potions > 0) {
        p$potions <- p$potions - 1
        p$hp <- min(p$max_hp, p$hp + 40)
        cat(paste0(GREEN, "  Quaffed potion (+40 HP).\n", RESET))
      } else {
        cat(paste0(RED, "  No potions left!\n", RESET))
      }
      Sys.sleep(1)
    } else {
      # Sample Markov next room
      p$current_room <- markov_transition(p$current_room, TRANS_MATRIX_ROOMS)
    }
  }

  clear_screen()
  if (p$floor > 5) {
    cat(paste0(GREEN, BOLD, "\n  🏆 CONGRATULATIONS! YOU VANQUISHED THE MARKOV CRYPT! 🏆\n", RESET))
    cat(sprintf("  Final Score: %d | Total Gold: %d | Rooms Cleared: %d\n\n", p$score, p$gold, p$rooms_cleared))
  } else {
    cat(paste0(RED, BOLD, "\n  💀 YOUR RUN HAS ENDED IN THE DEPTHS OF THE CRYPT... 💀\n", RESET))
    cat(sprintf("  Floor Reached: %d | Gold Collected: %d | Rooms Cleared: %d\n\n", p$floor, p$gold, p$rooms_cleared))
  }

  invisible(p)
}

if (!interactive()) {
  play_markov_roguelike()
}
