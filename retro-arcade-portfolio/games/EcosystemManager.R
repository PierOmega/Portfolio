#!/usr/bin/env Rscript
# ==============================================================================
# ECOSYSTEM MANAGER // BIOSPHERE PROTOCOL
# Engineered for RStudio & Terminal R (v4.0+)
# Pure Base R - Zero External Dependencies Required
#
# A Lotka-Volterra mathematical ecosystem simulation game.
# Balance Flora, Herbivores, Apex Predators, and Hydrology across 20 seasons.
# ==============================================================================

# ANSI Color Codes for Rich Terminal Output
ESC   <- "\033["
RESET <- paste0(ESC, "0m")
BOLD  <- paste0(ESC, "1m")
DIM   <- paste0(ESC, "2m")
GREEN <- paste0(ESC, "32m")
RED   <- paste0(ESC, "31m")
CYAN  <- paste0(ESC, "36m")
YEL   <- paste0(ESC, "33m")
MAG   <- paste0(ESC, "35m")
BLUE  <- paste0(ESC, "34m")
WHITE <- paste0(ESC, "37m")
BG_DARK <- paste0(ESC, "40m")

clear_screen <- function() {
  cat("\014") # Form feed for RStudio
  cat(paste0(ESC, "2J", ESC, "H")) # ANSI clear for terminal
}

# Sparkline generator in pure text
draw_bar <- function(val, max_val = 100, width = 20, col = GREEN) {
  ratio <- max(0, min(1, val / max_val))
  filled <- round(ratio * width)
  empty <- width - filled
  bar_str <- paste0(strrep("█", filled), strrep("░", empty))
  paste0(col, "[", bar_str, "] ", sprintf("%3.0f", val), RESET)
}

# Initial State
init_state <- function() {
  list(
    season = 1,
    max_seasons = 20,
    credits = 600,
    stability = 100,
    # Ecological variables
    flora = 500,        # Biomass (kg/m^2)
    herbivores = 60,    # Population
    predators = 12,     # Population
    water = 80,         # Water table (0-100)
    soil = 75,          # Soil Nutrients (0-100)
    temp = 22,          # Temperature (°C)
    weather = "Clear Skies",
    # History for telemetry and graphing
    history = list(
      season = c(1),
      flora = c(500),
      herbivores = c(60),
      predators = c(12),
      stability = c(100)
    ),
    log = c("Biosphere Dome initialized. Equilibrium systems nominal.")
  )
}

# ASCII Landscape Art based on dominant state
render_landscape <- function(st) {
  # Weather icons
  w_icon <- switch(st$weather,
    "Clear Skies" = " [ ☼ SUNNY / OPTIMAL ] ",
    "Severe Drought" = " [ ⚠ SEVERE DROUGHT ] ",
    "Torrential Monsoon" = " [ ⛈ MONSOON RAIN ] ",
    "Spore Bloom" = " [ ☣ SPORE BLOOM ] ",
    "Cryo Wave" = " [ ❄ CRYO COLD FRONT ] ",
    " [ ☼ STABLE ] "
  )

  cat(paste0(CYAN, BOLD, "  +-------------------------------------------------------------+", RESET, "\n"))
  cat(paste0(CYAN, BOLD, "  |       NARM BIOSPHERE SIMULATOR // VAULT SECTOR #7          |", RESET, "\n"))
  cat(paste0(CYAN, BOLD, "  +-------------------------------------------------------------+", RESET, "\n"))

  # Dynamic ASCII tree density based on flora
  trees <- if (st$flora > 600) {
    paste0(GREEN, "   /\\  /\\  /\\  /\\   (,,) (,,)   /\\  /\\  /\\   /\\  /\\  /\\", RESET)
  } else if (st$flora > 300) {
    paste0(GREEN, "   /\\    /\\    /\\     (..)      /\\    /\\       /\\", RESET)
  } else {
    paste0(YEL, "    |      /\\          ..         |      /\\       |", RESET)
  }

  # Dynamic animal presence
  creatures <- sprintf("   🦌 Gazelles: %d  |  🐺 Shadow Wolves: %d", st$herbivores, st$predators)

  cat(paste0(CYAN, "  | Weather:", w_icon, sprintf(" Temp: %2.0f°C", st$temp), RESET, "\n"))
  cat(paste0("  |", trees, RESET, "\n"))
  cat(paste0(DIM, "  |  ~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~.~  |", RESET, "\n"))
  cat(paste0(WHITE, "  |", creatures, RESET, "\n"))
  cat(paste0(CYAN, BOLD, "  +-------------------------------------------------------------+", RESET, "\n"))
}

# Display Status Dashboard
render_dashboard <- function(st) {
  cat(paste0("\n", BOLD, WHITE, "  SEASON ", st$season, " OF ", st$max_seasons, "  |  ENERGY CREDITS: ", YEL, st$credits, " EC", WHITE, "  |  STABILITY: ", 
             if (st$stability >= 70) paste0(GREEN, st$stability, "%") else if (st$stability >= 40) paste0(YEL, st$stability, "%") else paste0(RED, st$stability, "%"), RESET, "\n\n"))

  cat("  [TROPHIC LEVELS & HYDROLINK]\n")
  cat("  1. Flora Biomass : ", draw_bar(st$flora, 1000, 22, GREEN), sprintf("  (%d kg/m²)\n", round(st$flora)))
  cat("  2. Herbivores    : ", draw_bar(st$herbivores, 200, 22, CYAN), sprintf("  (%d heads)\n", round(st$herbivores)))
  cat("  3. Apex Predators: ", draw_bar(st$predators, 50, 22, MAG), sprintf("  (%d wolves)\n", round(st$predators)))
  cat("  4. Soil Fertility: ", draw_bar(st$soil, 100, 22, YEL), sprintf("  (%d%% NPK)\n", round(st$soil)))
  cat("  5. Water Table   : ", draw_bar(st$water, 100, 22, BLUE), sprintf("  (%d%% Hydration)\n", round(st$water)))

  cat(paste0("\n", DIM, "  LOG: ", tail(st$log, 1), RESET, "\n"))
  cat(paste0(DIM, "  -------------------------------------------------------------", RESET, "\n"))
}

# Run Lotka-Volterra Discrete Step
step_ecosystem <- function(st) {
  # 1. Weather Event Roll (25% chance of weather event)
  weather_roll <- runif(1)
  if (weather_roll < 0.15) {
    st$weather <- "Severe Drought"
    st$water <- max(10, st$water - 35)
    st$temp <- st$temp + runif(1, 4, 8)
    st$log <- c(st$log, "ALERT: Severe drought scorching the basin! Water table dropped.")
  } else if (weather_roll < 0.25) {
    st$weather <- "Torrential Monsoon"
    st$water <- min(100, st$water + 40)
    st$temp <- max(14, st$temp - 4)
    st$log <- c(st$log, "WEATHER: Monsoon rain replenished underground reservoirs.")
  } else if (weather_roll < 0.32) {
    st$weather <- "Spore Bloom"
    st$flora <- min(1000, st$flora * 1.3)
    st$soil <- max(10, st$soil - 20)
    st$log <- c(st$log, "EVENT: Spore Bloom accelerated plant growth but depleted soil.")
  } else {
    st$weather <- "Clear Skies"
    st$temp <- round(runif(1, 19, 25), 1)
  }

  # 2. Flora Dynamics:
  # Carrying capacity influenced by soil and water
  carrying_capacity <- (st$soil * 6) + (st$water * 5)
  flora_growth_rate <- 0.35 * (st$water / 100) * (st$soil / 100)
  consumption <- 1.4 * st$herbivores

  st$flora <- max(0, st$flora + (flora_growth_rate * st$flora * (1 - st$flora / carrying_capacity)) - consumption)

  # 3. Herbivore Dynamics:
  # Starvation if flora is scarce
  food_ratio <- if (st$flora > 0) min(2.0, st$flora / (st$herbivores * 4 + 1)) else 0
  herb_birth_rate <- 0.25 * food_ratio
  herb_predation <- 0.9 * st$predators
  herb_natural_death <- 0.08 * st$herbivores

  st$herbivores <- max(0, st$herbivores + (herb_birth_rate * st$herbivores) - herb_predation - herb_natural_death)

  # 4. Predator Dynamics:
  prey_ratio <- if (st$predators > 0) min(2.0, (st$herbivores * 0.4) / (st$predators + 1)) else 0
  pred_birth_rate <- 0.18 * prey_ratio
  pred_starvation <- if (prey_ratio < 0.5) 0.30 * st$predators else 0.08 * st$predators

  st$predators <- max(0, st$predators + (pred_birth_rate * st$predators) - pred_starvation)

  # 5. Soil & Water natural cycles
  st$water <- max(5, min(100, st$water - 8 + (if (st$flora > 400) 4 else 0))) # Flora retains water
  st$soil <- max(10, min(100, st$soil - 4 + (st$herbivores * 0.08))) # Decomposing waste enriches soil

  # 6. Stability calculation
  # Penalties for extinctions or wild extremes
  penalties <- 0
  if (st$flora < 100) penalties <- penalties + 25
  if (st$herbivores < 10) penalties <- penalties + 30
  if (st$herbivores > 180) penalties <- penalties + 15
  if (st$predators < 2) penalties <- penalties + 20
  if (st$water < 20) penalties <- penalties + 15

  current_stab <- max(0, 100 - penalties)
  st$stability <- round(0.7 * st$stability + 0.3 * current_stab)

  # Reward credits for good stability
  reward <- round(st$stability * 1.5)
  st$credits <- st$credits + reward

  # Advance season
  st$season <- st$season + 1

  # Log history
  st$history$season <- c(st$history$season, st$season)
  st$history$flora <- c(st$history$flora, round(st$flora))
  st$history$herbivores <- c(st$history$herbivores, round(st$herbivores))
  st$history$predators <- c(st$history$predators, round(st$predators))
  st$history$stability <- c(st$history$stability, st$stability)

  st
}

# Main Game Loop
play_ecosystem_manager <- function() {
  st <- init_state()

  while (st$season <= st$max_seasons && st$stability > 15) {
    clear_screen()
    render_landscape(st)
    render_dashboard(st)

    cat(paste0(BOLD, "  INTERVENTIONS AVAILABLE:", RESET, "\n"))
    cat(paste0("  ", GREEN, "[1] Plant Flora Canopy", RESET, "    (-75 EC) -> +180 Biomass\n"))
    cat(paste0("  ", CYAN,  "[2] Release Herbivores", RESET, "    (-120 EC) -> +25 Gazelles\n"))
    cat(paste0("  ", MAG,   "[3] Introduce Predators", RESET, "  (-150 EC) -> +6 Shadow Wolves\n"))
    cat(paste0("  ", BLUE,  "[4] Cloud Seeding & Irrigation", RESET, " (-90 EC) -> +35% Water\n"))
    cat(paste0("  ", YEL,   "[5] Enrich Soil Micro-Nutrients", RESET, " (-80 EC) -> +30% Soil\n"))
    cat(paste0("  ", WHITE, "[6] Pass Season (Observe Dynamics)", RESET, "\n"))
    cat(paste0("  ", DIM,   "[7] Plot Historical Telemetry", RESET, "\n"))
    cat(paste0("  ", RED,   "[Q] Terminate Simulation", RESET, "\n\n"))

    prompt_msg <- paste0(BOLD, CYAN, "  Choose Protocol [1-7, Q]: ", RESET)
    choice <- toupper(trimws(readline(prompt = prompt_msg)))

    if (choice == "Q") {
      cat(paste0(RED, "\n  [SIMULATION ABORTED BY USER]\n", RESET))
      return(invisible(st))
    } else if (choice == "1") {
      if (st$credits >= 75) {
        st$credits <- st$credits - 75
        st$flora <- min(1000, st$flora + 180)
        st$log <- c(st$log, "ACTION: Flora canopy seeded (+180 kg/m²).")
        st <- step_ecosystem(st)
      } else {
        cat(paste0(RED, "  Insufficient Energy Credits!\n", RESET))
        Sys.sleep(1)
      }
    } else if (choice == "2") {
      if (st$credits >= 120) {
        st$credits <- st$credits - 120
        st$herbivores <- st$herbivores + 25
        st$log <- c(st$log, "ACTION: 25 Forest Gazelles introduced to the valley.")
        st <- step_ecosystem(st)
      } else {
        cat(paste0(RED, "  Insufficient Energy Credits!\n", RESET))
        Sys.sleep(1)
      }
    } else if (choice == "3") {
      if (st$credits >= 150) {
        st$credits <- st$credits - 150
        st$predators <- st$predators + 6
        st$log <- c(st$log, "ACTION: 6 Shadow Wolves tagged and released into the wild.")
        st <- step_ecosystem(st)
      } else {
        cat(paste0(RED, "  Insufficient Energy Credits!\n", RESET))
        Sys.sleep(1)
      }
    } else if (choice == "4") {
      if (st$credits >= 90) {
        st$credits <- st$credits - 90
        st$water <- min(100, st$water + 35)
        st$log <- c(st$log, "ACTION: Atmospheric Cloud Seeding deployed. Hydrology improved.")
        st <- step_ecosystem(st)
      } else {
        cat(paste0(RED, "  Insufficient Energy Credits!\n", RESET))
        Sys.sleep(1)
      }
    } else if (choice == "5") {
      if (st$credits >= 80) {
        st$credits <- st$credits - 80
        st$soil <- min(100, st$soil + 30)
        st$log <- c(st$log, "ACTION: NPK Micro-Nutrients infused into soil layer.")
        st <- step_ecosystem(st)
      } else {
        cat(paste0(RED, "  Insufficient Energy Credits!\n", RESET))
        Sys.sleep(1)
      }
    } else if (choice == "6") {
      st$log <- c(st$log, "ACTION: Natural seasonal cycle observed.")
      st <- step_ecosystem(st)
    } else if (choice == "7") {
      # Plot historical data in terminal
      cat("\n  ================ POPULATION HISTOGRAM ================\n")
      for (i in seq_along(st$history$season)) {
        s <- st$history$season[i]
        fl <- st$history$flora[i]
        hb <- st$history$herbivores[i]
        pr <- st$history$predators[i]
        cat(sprintf("  S%02d | Flora: %-12s | Herb: %-10s | Pred: %-6s\n", 
                    s, 
                    strrep("♣", min(12, round(fl / 80))),
                    strrep("o", min(10, round(hb / 20))),
                    strrep("▲", min(6, round(pr / 6)))))
      }
      cat("  ======================================================\n")
      cat(paste0(DIM, "  Press [ENTER] to return to dashboard...", RESET))
      readline()
    }
  }

  # Victory / Loss Summary
  clear_screen()
  if (st$season > st$max_seasons && st$stability >= 60) {
    cat(paste0(GREEN, BOLD, "\n  🎉 MISSION SUCCESSFUL: BIOSPHERE EQUILIBRIUM ACHIEVED! 🎉\n", RESET))
    cat(sprintf("  You maintained stability for all 20 seasons!\n  Final Stability Score: %d%%\n  Treasury Balance: %d EC\n\n", st$stability, st$credits))
  } else {
    cat(paste0(RED, BOLD, "\n  💀 BIOSPHERE COLLAPSE: TROPHIC WEB UNRAVELED! 💀\n", RESET))
    cat(sprintf("  The ecosystem destabilized at Season %d.\n  Final Stability: %d%%\n\n", st$season, st$stability))
  }

  invisible(st)
}

# Run directly if executed as script
if (!interactive()) {
  play_ecosystem_manager()
}
