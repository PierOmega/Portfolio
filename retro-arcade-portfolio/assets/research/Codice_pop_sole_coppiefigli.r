# ==============================================================================
# ANALISI DEI REDDITI, DELLE PERSONE SOLE E DELLE COPPIE CON FIGLI (2015-2024)
# ==============================================================================

# 1. CARICAMENTO DELLE LIBRERIE
# Il pacchetto tidyverse include readr, dplyr, tidyr e ggplot2
library(tidyverse)

# 2. LETTURA DEL FILE DATI
# Assicurati che il file "cf_ps.csv" sia nella tua cartella di lavoro
df_totale <- read_csv("cf_ps.csv")

# 3. TRASFORMAZIONE E AGGREGAZIONE DEI DATI
# Trasformiamo i dati in formato "wide" per calcolare facilmente le somme tra colonne
df_wide <- df_totale %>%
  pivot_wider(names_from = c(Indicatore, Misura), 
              values_from = Osservazione, 
              names_sep = "_")

# Eseguiamo le aggregazioni richieste (usiamo i Valori in migliaia)
df_analizzati <- df_wide %>%
  mutate(
    # Somma delle persone sole sotto i 65 anni
    Persone_Sole_Meno_65_Migliaia = `Persone sole m e f con meno di 45 anni_Valori in migliaia` + 
      `Persone sole m e f con 45-64 anni_Valori in migliaia`,
    
    # Somma totale delle coppie con figli
    Coppie_Con_Figli_Totale_Migliaia = `Coppie con 1 figlio_Valori in migliaia` + 
      `Coppie con 2 figli_Valori in migliaia` + 
      `Coppie con 3 o più figli_Valori in migliaia`
  ) %>%
  # Selezioniamo e rinominiamo solo le colonne che ci servono per i grafici e le correlazioni
  select(
    Anno = TIME_PERIOD,
    Persone_Sole_Meno_65_Migliaia,
    Coppie_Con_Figli_Totale_Migliaia,
    Reddito_Sole_Meno_65 = `Reddito medio Persone sole con meno di 65 anni_in euro`,
    Reddito_Sole_Over_65 = `Reddito medio Persone sole con 65 anni o più_in euro`,
    Reddito_Coppie_Minori = `Reddito medio Coppia con almeno un figlio minore_in euro`,
    Reddito_Coppie_Adulti = `Reddito medio Coppia con figli adulti_in euro`
  )

# 4. CALCOLO DELLE CORRELAZIONI
# Creiamo una matrice di correlazione per le variabili aggregate e i relativi redditi
colonne_corr <- df_analizzati %>% 
  select(Persone_Sole_Meno_65_Migliaia, Coppie_Con_Figli_Totale_Migliaia, 
         Reddito_Sole_Meno_65, Reddito_Coppie_Minori, Reddito_Coppie_Adulti)

matrice_correlazione <- cor(colonne_corr, use = "complete.obs")
print("--- MATRICE DI CORRELAZIONE ---")
print(round(matrice_correlazione, 3))


# ==============================================================================
# 5. CREAZIONE DEI GRAFICI (GGPLOT2)
# ==============================================================================

# --- GRAFICO 1: Andamento dei Redditi Medi ---
grafico_redditi <- df_analizzati %>%
  select(Anno, Reddito_Sole_Meno_65, Reddito_Sole_Over_65, Reddito_Coppie_Minori, Reddito_Coppie_Adulti) %>%
  pivot_longer(cols = -Anno, names_to = "Categoria", values_to = "Euro") %>%
  ggplot(aes(x = Anno, y = Euro, color = Categoria)) +
  geom_line(linewidth = 1.2) +
  geom_point(size = 2.5) +
  labs(title = "Andamento dei Redditi Medi (2015-2024)",
       x = "Anno", y = "Reddito Medio (Euro)", color = "Tipologia Familiare") +
  scale_x_continuous(breaks = 2015:2024) +
  theme_minimal() +
  theme(legend.position = "bottom", plot.title = element_text(face = "bold", size = 14))

print(grafico_redditi)

# --- GRAFICO 2: Andamento delle Persone Sole (<65 Anni Aggregate) ---
grafico_sole <- ggplot(df_analizzati, aes(x = Anno, y = Persone_Sole_Meno_65_Migliaia)) +
  geom_line(color = "darkorange", linewidth = 1.2) +
  geom_point(color = "darkorange", size = 2.5) +
  labs(title = "Andamento delle Persone Sole con meno di 65 anni",
       subtitle = "Dati aggregati (Meno di 45 anni + Fascia 45-64 anni)",
       x = "Anno", y = "Valori in Migliaia") +
  scale_x_continuous(breaks = 2015:2024) +
  theme_minimal() +
  theme(plot.title = element_text(face = "bold", size = 14))

print(grafico_sole)

# --- GRAFICO 3: Andamento delle Coppie con Figli (Totale Aggregato) ---
grafico_coppie <- ggplot(df_analizzati, aes(x = Anno, y = Coppie_Con_Figli_Totale_Migliaia)) +
  geom_line(color = "blueviolet", linewidth = 1.2) +
  geom_point(color = "blueviolet", size = 2.5) +
  labs(title = "Andamento Totale delle Coppie con Figli",
       subtitle = "Dati aggregati (1 figlio + 2 figli + 3 o più figli)",
       x = "Anno", y = "Valori in Migliaia") +
  scale_x_continuous(breaks = 2015:2024) +
  theme_minimal() +
  theme(plot.title = element_text(face = "bold", size = 14))

print(grafico_coppie)

# --- GRAFICO 4: Andamento Totale ---
grafico_tot <- ggplot(df_totale %>% filter(Misura == "Valori in migliaia"), aes(x = TIME_PERIOD, y = Osservazione, color = Indicatore)) +
  geom_line(linewidth = 1.2) +
  geom_point(size = 2.5) +
  labs(title = "Andamento delle Persone Sole e Coppie con figli",
       subtitle = "Divisi per fasce d'età e numero di figli",
       x = "Anno", y = "Valori in Migliaia") +
  scale_x_continuous(breaks = 2015:2024) +
  theme_minimal() +
  theme(plot.title = element_text(face = "bold", size = 14))

print(grafico_tot)

# --- GRAFICO 5: Mappa di Calore della Correlazione (Heatmap) ---
# Trasformiamo la matrice in un formato leggibile da ggplot
corr_lunga <- as.data.frame(matrice_correlazione) %>%
  rownames_to_column(var = "Variabile1") %>%
  pivot_longer(cols = -Variabile1, names_to = "Variabile2", values_to = "Correlazione")

grafico_correlazione <- ggplot(corr_lunga, aes(x = Variabile1, y = Variabile2, fill = Correlazione)) +
  geom_tile(color = "white") +
  geom_text(aes(label = round(Correlazione, 2)), color = "black", size = 4) +
  scale_fill_gradient2(low = "firebrick1", mid = "white", high = "dodgerblue3", 
                       midpoint = 0, limit = c(-1, 1)) +
  labs(title = "Matrice di Correlazione",
       subtitle = "Relazione tra Popolazione e Redditi Rispettivi",
       x = "", y = "", fill = "Indice r") +
  theme_minimal() +
  theme(axis.text.x = element_text(angle = 45, vjust = 1, hjust = 1),
        plot.title = element_text(face = "bold", size = 14))

print(grafico_correlazione)
