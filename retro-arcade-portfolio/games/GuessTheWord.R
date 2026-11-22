# ==============================================================================
#            🕹️  CYBER CIPHER // RETRO ARCADE WORD DECRYPTOR  🕹️
# ==============================================================================
# A retro terminal puzzle game where you decrypt security ciphers before the
# Cyber Shield generator destabilizes!
# ==============================================================================

# ---- ANSI COLOR PALETTE (Dynamic Terminal Illumination) ----
c_reset   <- "\033[0m"
c_bold    <- "\033[1m"
c_dim     <- "\033[2m"
c_green   <- "\033[1;32m"   # 100% - Stable
c_cyan    <- "\033[1;36m"   # 83%  - Minor fluctuation
c_yellow  <- "\033[1;33m"   # 66%  - Caution
c_amber   <- "\033[33m"     # 50%  - Elevated threat
c_red     <- "\033[1;31m"   # 33%  - Severe risk
c_crit    <- "\033[1;37;41m"# 17% / 0% - Critical Alert (White text on Red bg)
c_gray    <- "\033[90m"     # Depleted / inactive
c_white   <- "\033[1;37m"   # Neutral / available
c_purple  <- "\033[1;35m"   # Special accent

# ---- CIPHER VAULT (Words, Categories & Tactical Hints) ----
word_vault <- list(
  list(word = "fire",       cat = "NARM ELEMENTS",    hint = "Burns through Light in the cyclical pentagon"),
  list(word = "water",      cat = "NARM ELEMENTS",    hint = "Douses Fire and hydrates thirsty world trees"),
  list(word = "earth",      cat = "NARM ELEMENTS",    hint = "Unyielding vanguard that overwhelms Water"),
  list(word = "light",      cat = "NARM ELEMENTS",    hint = "Purges dark entities with blinding burst energy"),
  list(word = "dark",       cat = "NARM ELEMENTS",    hint = "Consumes Earth beneath primordial shadows"),
  list(word = "gladiator",  cat = "COLOSSEUM COMBAT", hint = "Armed champion fighting for arena immortality"),
  list(word = "arena",      cat = "COLOSSEUM COMBAT", hint = "The circular bloodstained battlegrounds of Petra"),
  list(word = "petra",      cat = "COLOSSEUM COMBAT", hint = "Chief combat physician stationed at the infirmary"),
  list(word = "tree",       cat = "TREE METEORS",     hint = "Living central core evading cosmic bombardment"),
  list(word = "meteor",     cat = "TREE METEORS",     hint = "Celestial hazard descending at 420 px/second"),
  list(word = "shield",     cat = "TREE METEORS",     hint = "Protective absorption barrier gained from hydration"),
  list(word = "citadel",    cat = "NARM WARS",        hint = "Heavily fortified headquarters awaiting destruction"),
  list(word = "gacha",      cat = "NARM WARS",        hint = "Summoning portal activated for 90 golden coins"),
  list(word = "arcade",     cat = "CYBER VAULT",      hint = "Retro interactive repository of WebAssembly games"),
  list(word = "telemetry",  cat = "CYBER VAULT",      hint = "Real-time stream logging duration, FPS, and score"),
  list(word = "vector",     cat = "CYBER VAULT",      hint = "Directional path calculated for kinematic objects")
)

max_wrong <- 6

# ---- Dual Input Handler (RStudio Console & Rscript Terminal) ----
if (!interactive()) {
  stdin_con <- file("stdin")
  open(stdin_con)
}

get_input <- function(prompt) {
  if (interactive()) {
    readline(prompt)
  } else {
    cat(prompt)
    line <- readLines(stdin_con, n = 1)
    if (length(line) == 0) return("quit")
    line
  }
}

# ---- Dynamic Colored Cyber Shield Visual Indicator ----
draw_shield_core <- function(wrong, max_wrong, streak, score) {
  shield_pct  <- max(0, round((1 - wrong / max_wrong) * 100))
  bars_filled <- max(0, max_wrong - wrong)
  bars_empty  <- wrong

  # Determine color scheme based on damage level
  if (wrong == 0) {
    core_color  <- c_green
    status_tag  <- paste0(c_green, "[ GREEN // STABLE ]", c_reset)
    status_desc <- "Shield generator at 100% peak output."
    core_art <- c(
      "       .-----------------------.",
      "      /   [ CORE ONLINE: OK ]   \\",
      "     |     [+]   ( ⚡ )   [+]     |",
      "     |       \\   =====   /       |",
      "      \\    [===============]    /",
      "       '-----------------------'"
    )
  } else if (wrong == 1) {
    core_color  <- c_cyan
    status_tag  <- paste0(c_cyan, "[ CYAN // ABSORPTION ]", c_reset)
    status_desc <- "Minor power flicker. Buffer depleted."
    core_art <- c(
      "       .-----------------------.",
      "      /   [ DEFLECTION: 83% ]   \\",
      "     |     [!]   ( ~ )   [+]     |",
      "     |       \\   ====.   /       |",
      "      \\    [===. . . ======]    /",
      "       '-----------------------'"
    )
  } else if (wrong == 2) {
    core_color  <- c_yellow
    status_tag  <- paste0(c_yellow, "[ YELLOW // CAUTION ]", c_reset)
    status_desc <- "Power diverted to auxiliary coils."
    core_art <- c(
      "       .-----------------------.",
      "      /   [ FLUCTUATION: 66% ]  \\",
      "     |     [!]   ( * )   [!]     |",
      "     |          == . ==          |",
      "      \\    [==.  .   .  .==]    /",
      "       '-----------------------'"
    )
  } else if (wrong == 3) {
    core_color  <- c_amber
    status_tag  <- paste0(c_amber, "[ AMBER // ELEVATED ]", c_reset)
    status_desc <- "Warning: Core containment heating up."
    core_art <- c(
      "       .-----------------------.",
      "      /   [ POWER SURGE: 50% ]  \\",
      "     |     <!>   ( # )   <!>     |",
      "     |         \\       /         |",
      "      \\    [= .   * *   . =]    /",
      "       '-----------------------'"
    )
  } else if (wrong == 4) {
    core_color  <- c_red
    status_tag  <- paste0(c_red, "[ RED // SEVERE RISK ]", c_reset)
    status_desc <- "Field breach imminent! Structural fracture."
    core_art <- c(
      "       .-----------------------.",
      "      /   <!> HIGH VOLTAGE <!>  \\",
      "     |     <X>   ( X )   <X>     |",
      "     |        \\  / \\  /          |",
      "      \\    [ x   .   .   x ]    /",
      "       '-----------------------'"
    )
  } else if (wrong == 5) {
    core_color  <- c_red
    status_tag  <- paste0(c_crit, " !!! CRITICAL ALARM // 1 HIT LEFT !!! ", c_reset)
    status_desc <- "EMERGENCY: 1 hit before core collapse!"
    core_art <- c(
      "       .-----------------------.",
      "      /   !!! CRITICAL ALARM !!!\\",
      "     |     /!\\   (!_!)   /!\\     |",
      "     |        \\\\   !   //        |",
      "      \\    [! ! ! ! ! ! ! !]    /",
      "       '-----------------------'"
    )
  } else {
    core_color  <- c_crit
    status_tag  <- paste0(c_crit, " *** SYSTEM BREACH // MELTDOWN *** ", c_reset)
    status_desc <- "CONTAINMENT BREACHED. TERMINAL OFFLINE."
    core_art <- c(
      "       . - - - - - - - - - - - .",
      "      /   *** SYSTEM BREACH *** \\",
      "     |      X _ X     X _ X      |",
      "     |       /===========\\       |",
      "      \\    [ C O R E   O F F ]  /",
      "       ' - - - - - - - - - - - '"
    )
  }

  # Colored shield bar: Active units colored, depleted units gray
  filled_str <- if (bars_filled > 0) paste0(core_color, paste(rep("#", bars_filled), collapse = " "), c_reset) else ""
  empty_str  <- if (bars_empty > 0)  paste0(c_gray, paste(rep(".", bars_empty), collapse = " "), c_reset) else ""
  space_sep  <- if (bars_filled > 0 && bars_empty > 0) " " else ""
  bar_display <- paste0("[ ", filled_str, space_sep, empty_str, " ]")

  cat("\n")
  cat(core_color, core_art[1], c_reset, sprintf("     SHIELD: %s %s%d%%%s\n", bar_display, core_color, shield_pct, c_reset))
  cat(core_color, core_art[2], c_reset, sprintf("     THREAT: %s\n", status_tag))
  cat(core_color, core_art[3], c_reset, sprintf("     ATTEMPTS REMAINING: %s%d / %d%s\n", core_color, max_wrong - wrong, max_wrong, c_reset))
  cat(core_color, core_art[4], c_reset, sprintf("     STREAK: %s%d%s  |  TOTAL SCORE: %s%s pts%s\n", 
                                                c_purple, streak, c_reset, c_yellow, format(score, big.mark = ","), c_reset))
  cat(core_color, core_art[5], c_reset, sprintf("     STATUS: %s%s%s\n", c_white, status_desc, c_reset))
  cat(core_color, core_art[6], c_reset, "\n\n")
}

# ---- Alphabet Matrix (Colored Letter Bank Display) ----
draw_alphabet_tracker <- function(guessed, letters_in_word) {
  all_letters <- LETTERS
  display_letters <- sapply(all_letters, function(ch) {
    low <- tolower(ch)
    if (low %in% guessed) {
      if (low %in% letters_in_word) {
        paste0(c_green, "[", ch, "]", c_reset)   # Hit!
      } else {
        paste0(c_gray, " . ", c_reset)          # Miss!
      }
    } else {
      paste0(c_white, " ", ch, " ", c_reset)    # Available
    }
  })

  cat(c_dim, "ALPHABET TRACKER ( [Letter]=Found  .=Missed  Letter=Available ):\n", c_reset, sep = "")
  row1 <- paste(display_letters[1:13], collapse = " ")
  row2 <- paste(display_letters[14:26], collapse = " ")
  cat("  ", row1, "\n")
  cat("  ", row2, "\n\n")
}

# ---- Play a Single Cipher Round ----
play_round <- function(streak, score, round_num) {
  entry           <- word_vault[[sample(length(word_vault), 1)]]
  secret          <- entry$word
  category        <- entry$cat
  hint_text       <- entry$hint
  letters_in_word <- strsplit(secret, "")[[1]]
  guessed         <- character(0)
  wrong           <- 0
  hint_used       <- FALSE

  cat("\n", c_cyan, "======================================================================\n", c_reset, sep = "")
  cat(c_bold, c_yellow, "  🕹️  CYBER CIPHER // RETRO ARCADE WORD DECRYPTOR (ROUND #", round_num, ")\n", c_reset, sep = "")
  cat(c_cyan, "======================================================================\n", c_reset, sep = "")
  cat(sprintf("SECURITY CATEGORY: %s[ %s ]%s    CIPHER LENGTH: %s%d CHARACTERS%s\n", 
              c_purple, category, c_reset, c_yellow, nchar(secret), c_reset))

  repeat {
    draw_shield_core(wrong, max_wrong, streak, score)

    # Boxed Cipher Display with color: Green for discovered letters, Cyan for blanks
    tiles <- sapply(letters_in_word, function(ch) {
      if (ch %in% guessed) {
        paste0(c_green, c_bold, "[ ", toupper(ch), " ]", c_reset)
      } else {
        paste0(c_cyan, "[ _ ]", c_reset)
      }
    })
    cat("WORD CIPHER:\n  ", paste(tiles, collapse = "  "), "\n\n")

    # Alphabet Tracker
    draw_alphabet_tracker(guessed, letters_in_word)

    # Auto-hint trigger when down to last 2 lives
    if (wrong >= 4 && !hint_used) {
      cat(c_yellow, "💡 INTEL DECRYPTED: Hint: \"", hint_text, "\"\n\n", c_reset, sep = "")
      hint_used <- TRUE
    }

    # Victory Condition
    if (all(letters_in_word %in% guessed)) {
      round_pts <- (nchar(secret) * 120) + ((max_wrong - wrong) * 80) + (if (!hint_used) 150 else 0)
      cat(c_green, "**********************************************************************\n", c_reset)
      cat(c_green, c_bold, "  ★ ACCESS GRANTED // CIPHER DECRYPTED! ★\n", c_reset)
      cat(c_green, "  Target Code: '", toupper(secret), "' | Round Bonus: +", round_pts, " pts!\n", sep = "", c_reset)
      cat(c_white, "  Briefing: ", hint_text, "\n", sep = "", c_reset)
      cat(c_green, "**********************************************************************\n", c_reset)
      return(list(won = TRUE, points = round_pts))
    }

    # Defeat Condition
    if (wrong >= max_wrong) {
      cat(c_red, "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX\n", c_reset)
      cat(c_crit, "  ✖ SECURITY LOCKDOWN // SYSTEM OVERLOAD! ✖  ", c_reset, "\n")
      cat(c_red, "  Shields collapsed! The secret cipher key was: '", toupper(secret), "'\n", sep = "", c_reset)
      cat(c_white, "  Lore Intel: ", hint_text, "\n", sep = "", c_reset)
      cat(c_red, "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX\n", c_reset)
      return(list(won = FALSE, points = 0))
    }

    # Player Input
    prompt_str <- paste0(c_bold, c_yellow, ">> Enter a letter, whole word, 'hint', or 'quit': ", c_reset)
    guess <- tolower(trimws(get_input(prompt_str)))

    if (guess == "quit") {
      cat(c_amber, "\nSession aborted. The secret key was '", toupper(secret), "'.\n", c_reset, sep = "")
      return(list(won = FALSE, points = 0, quit = TRUE))
    }

    if (guess == "hint") {
      cat(c_yellow, "\n💡 INTEL HINT: \"", hint_text, "\"\n\n", c_reset, sep = "")
      hint_used <- TRUE
      next
    }

    if (!grepl("^[a-z]+$", guess)) {
      cat(c_red, "\n[!] INVALID INPUT: Letters A-Z only.\n", c_reset)
      next
    }

    if (nchar(guess) > 1) {
      # Whole word solve attempt
      if (guess == secret) {
        guessed <- unique(c(guessed, letters_in_word))
      } else {
        cat(c_red, "\n[-] INCORRECT OVERRIDE: '", toupper(guess), "' is not the cipher key! Power drained.\n", c_reset, sep = "")
        wrong <- wrong + 1
      }
    } else {
      # Single letter guess
      if (guess %in% guessed) {
        cat(c_amber, "\n[?] Redundant query: Letter '", toupper(guess), "' was already transmitted.\n", c_reset, sep = "")
      } else {
        guessed <- c(guessed, guess)
        if (guess %in% letters_in_word) {
          cat(c_green, "\n[+] FREQUENCY MATCH! Character '", toupper(guess), "' confirmed in cipher stream.\n", c_reset, sep = "")
        } else {
          cat(c_red, "\n[-] NEGATIVE: Character '", toupper(guess), "' is not in the stream. Shield impacted!\n", c_reset, sep = "")
          wrong <- wrong + 1
        }
      }
    }
  }
}

# ---- Main Arcade Game Loop ----
total_wins     <- 0
total_games    <- 0
current_streak <- 0
best_streak    <- 0
total_score    <- 0

cat("\014") # Clear terminal screen if supported
cat("\n")
cat(c_cyan, "======================================================================\n", c_reset)
cat(c_bold, c_white, "          CYBER CIPHER // RETRO ARCADE WORD DECRYPTOR                \n", c_reset)
cat(c_purple, "               Engineered in R // CyberVault Edition                 \n", c_reset)
cat(c_cyan, "======================================================================\n", c_reset)
cat(c_dim, "Mission: Intercept encrypted keywords from Narm Wars, Tree Meteors,   \n")
cat("and Gladiators Arena. Preserve the Cyber Shield generator!           \n", c_reset)
cat(c_cyan, "======================================================================\n", c_reset)

repeat {
  total_games <- total_games + 1
  result <- play_round(current_streak, total_score, total_games)

  if (isTRUE(result$quit)) break

  if (result$won) {
    total_wins     <- total_wins + 1
    current_streak <- current_streak + 1
    best_streak    <- max(best_streak, current_streak)
    total_score    <- total_score + result$points
  } else {
    current_streak <- 0
  }

  win_rate <- round((total_wins / total_games) * 100, 1)
  cat(sprintf("\n%sARCADE STATS: Wins: %d/%d (%s%%) | Current Streak: %d | Best: %d | Total Score: %s%s\n",
              c_purple, total_wins, total_games, win_rate, current_streak, best_streak, format(total_score, big.mark = ","), c_reset))

  again <- tolower(trimws(get_input(paste0("\n", c_yellow, ">> Decrypt another cipher? (y/n): ", c_reset))))
  if (!again %in% c("y", "yes")) break
  cat("\014") # Clear for next round
}

cat("\n", c_cyan, "======================================================================\n", c_reset)
cat(c_bold, "  TERMINAL DISCONNECTED. Thanks for playing Cyber Cipher!\n", c_reset)
cat(c_yellow, "  Final Career Score: ", format(total_score, big.mark = ","), " pts\n", c_reset, sep = "")
cat(c_cyan, "======================================================================\n\n", c_reset)
