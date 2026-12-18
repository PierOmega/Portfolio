[CmdletBinding()]
param(
    [string]$VaultPath = 'C:\Users\pier1\Projects',
    [string]$PortfolioRoot = '',
    [switch]$Force
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($PortfolioRoot)) {
    $PortfolioRoot = Join-Path (Split-Path -Parent $PSScriptRoot) 'retro-arcade-portfolio'
}

. (Join-Path $PSScriptRoot 'ObsidianSyncHelpers.ps1')

if (-not (Test-Path -LiteralPath $VaultPath)) {
    throw "Obsidian vault not found at: $VaultPath"
}
if (-not (Test-Path -LiteralPath $PortfolioRoot)) {
    throw "Portfolio root not found at: $PortfolioRoot"
}

$dataDir = Join-Path $PortfolioRoot 'data'
$games = Read-JsonArrayUtf8 -Path (Join-Path $dataDir 'games.json')
$analyses = Read-JsonArrayUtf8 -Path (Join-Path $dataDir 'analyses.json')
$stories = Read-JsonArrayUtf8 -Path (Join-Path $dataDir 'stories.json')
$characters = Read-JsonArrayUtf8 -Path (Join-Path $dataDir 'narm_characters.json')
$weapons = Read-JsonArrayUtf8 -Path (Join-Path $dataDir 'weapons.json')

$stats = [ordered]@{
    Created = 0
    Updated = 0
    Skipped = 0
}

function Save-CreationNote {
    param(
        [string]$Path,
        [System.Collections.IDictionary]$Frontmatter,
        [string]$Body
    )
    $exists = Test-Path -LiteralPath $Path
    if ($exists -and -not $Force) {
        $stats.Skipped++
        return
    }
    $noteText = Build-ObsidianNote -Frontmatter $Frontmatter -Body $Body
    Write-Utf8NoBom -Path $Path -Content $noteText
    if ($exists) { $stats.Updated++ } else { $stats.Created++ }
}

# ---------------------------------------------------------------------------
# 1. Export Games -> Portfolio/Games/<Title>.md
# ---------------------------------------------------------------------------
foreach ($g in $games) {
    $safeName = ConvertTo-SafeFileName -Name $g.title
    $notePath = Join-Path $VaultPath "Portfolio\Games\$safeName.md"

    $fm = [ordered]@{
        Titolo         = [string]$g.title
        portfolio_id   = [string]$g.id
        portfolio_type = 'game'
        publish        = $true
        Stato          = 'Pubblicato'
        Tagline        = [string]$g.tagline
        Linguaggio     = [string]$g.language
        Framework      = [string]$g.framework
        Genere         = [string]$g.genre
        Badge          = [string]$g.badge
        Anno           = [int]$g.year
        Rating         = [double]$g.rating
        RatingCount    = [int]$g.ratingCount
        Plays          = [int]$g.plays
        LOC            = [int]$g.loc
        GitHub         = [string]$g.github
        PlayPath       = [string]$g.path
        Color          = [string]$g.color
        Icon           = [string]$g.icon
        tags           = @('Portfolio', 'game', ([string]$g.language))
    }

    $specLines = New-Object System.Collections.Generic.List[string]
    if ($null -ne $g.specs) {
        foreach ($prop in $g.specs.PSObject.Properties) {
            $specLines.Add("- **$($prop.Name)**: $($prop.Value)")
        }
    }

    $relatedLinks = '[[Portfolio Hub]] | [[Portfolio.base]]'
    if ($g.id -match 'narm|elara') {
        $relatedLinks += ' | [[I continenti di Narm]] | [[Narm World.base]]'
    }
    elseif ($g.id -eq 'tree-meteors') {
        $relatedLinks += ' | [[Il piano/Portfolio]] | [[Seme]]'
    }

    $body = @"
# $($g.title)

> $($g.tagline)

$relatedLinks

## Description

$($g.description)

## Controls

$($g.controls)

## Technical Specs

$($specLines -join "`n")
"@

    Save-CreationNote -Path $notePath -Frontmatter $fm -Body $body
}

# ---------------------------------------------------------------------------
# 2. Export Research & Dev Logs -> Portfolio/Research/<Title>.md
# ---------------------------------------------------------------------------
foreach ($a in $analyses) {
    $safeName = ConvertTo-SafeFileName -Name $a.title
    $notePath = Join-Path $VaultPath "Portfolio\Research\$safeName.md"

    $tagList = New-Object System.Collections.ArrayList
    [void]$tagList.Add('Portfolio')
    [void]$tagList.Add('research')
    if ($a.tags) {
        foreach ($t in $a.tags) {
            if (-not $tagList.Contains([string]$t)) {
                [void]$tagList.Add([string]$t)
            }
        }
    }

    $fm = [ordered]@{
        Titolo           = [string]$a.title
        portfolio_id     = [string]$a.id
        portfolio_type   = 'analysis'
        publish          = $true
        Stato            = 'Pubblicato'
        Subtitle         = [string]$a.subtitle
        Badge            = [string]$a.badge
        FeaturedLanguage = [string]$a.featuredLanguage
        Date             = [string]$a.date
        ReadTime         = [string]$a.readTime
        Author           = [string]$a.author
        HeroStat         = [string]$a.heroStat
        HeroStatLabel    = [string]$a.heroStatLabel
        PdfUrl           = if ($a.PSObject.Properties['pdfUrl']) { [string]$a.pdfUrl } else { '' }
        PdfTitle         = if ($a.PSObject.Properties['pdfTitle']) { [string]$a.pdfTitle } else { '' }
        RCodeUrl         = if ($a.PSObject.Properties['rCodeUrl']) { [string]$a.rCodeUrl } else { '' }
        DataAttribution  = if ($a.PSObject.Properties['dataAttribution']) { [string]$a.dataAttribution } else { '' }
        JokeDisclaimer   = if ($a.PSObject.Properties['jokeDisclaimer']) { [string]$a.jokeDisclaimer } else { '' }
        tags             = $tagList.ToArray()
    }

    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine("# $($a.title)")
    [void]$sb.AppendLine("")
    [void]$sb.AppendLine("[[Portfolio Hub]] | [[Portfolio.base]]")
    [void]$sb.AppendLine("")
    if ($a.subtitle) {
        [void]$sb.AppendLine("> $($a.subtitle)")
        [void]$sb.AppendLine("")
    }
    if ($a.abstract) {
        [void]$sb.AppendLine("## Abstract")
        [void]$sb.AppendLine("")
        [void]$sb.AppendLine([string]$a.abstract)
        [void]$sb.AppendLine("")
    }
    if ($a.metrics) {
        [void]$sb.AppendLine("## Metrics")
        [void]$sb.AppendLine("")
        foreach ($m in $a.metrics) {
            [void]$sb.AppendLine("- **$($m.label)**: $($m.value)")
        }
        [void]$sb.AppendLine("")
    }
    if ($a.sections) {
        foreach ($sec in $a.sections) {
            [void]$sb.AppendLine("## $($sec.heading)")
            [void]$sb.AppendLine("")
            [void]$sb.AppendLine([string]$sec.content)
            if ($sec.PSObject.Properties['image'] -and $sec.image) {
                [void]$sb.AppendLine("")
                [void]$sb.AppendLine("- Image: ``$($sec.image)``")
                if ($sec.PSObject.Properties['caption'] -and $sec.caption) {
                    [void]$sb.AppendLine("- Caption: $($sec.caption)")
                }
            }
            if ($sec.PSObject.Properties['images'] -and $sec.images) {
                [void]$sb.AppendLine("")
                foreach ($img in $sec.images) {
                    [void]$sb.AppendLine("- Image: ``$($img.src)`` — $($img.caption)")
                }
            }
            [void]$sb.AppendLine("")
        }
    }

    Save-CreationNote -Path $notePath -Frontmatter $fm -Body $sb.ToString()
}

# ---------------------------------------------------------------------------
# 3. Export Stories & Book Reviews -> Libri/, Narm/Storie/, Writing/
# ---------------------------------------------------------------------------
$libriDir = Join-Path $VaultPath 'Libri'
$libriTitleIndex = @{}
if (Test-Path -LiteralPath $libriDir) {
    Get-ChildItem -LiteralPath $libriDir -Filter '*.md' -File | ForEach-Object {
        $parsed = Parse-ObsidianNote -RawText (Read-Utf8Text -Path $_.FullName)
        if ($parsed.Frontmatter.Contains('Titolo') -and -not [string]::IsNullOrWhiteSpace($parsed.Frontmatter['Titolo'])) {
            $libriTitleIndex[$parsed.Frontmatter['Titolo'].ToLowerInvariant()] = $_.FullName
        }
        $libriTitleIndex[$_.BaseName.ToLowerInvariant()] = $_.FullName
    }
}

foreach ($s in $stories) {
    if ($s.type -eq 'review') {
        $meta = $s.reviewMeta
        $bookTitle = if ($meta -and $meta.bookTitle) { [string]$meta.bookTitle } else { [string]$s.title }
        $lookupKey = $bookTitle.ToLowerInvariant()
        $targetPath = if ($libriTitleIndex.ContainsKey($lookupKey)) {
            $libriTitleIndex[$lookupKey]
        }
        else {
            Join-Path $libriDir ((ConvertTo-SafeFileName -Name $bookTitle) + '.md')
        }

        $exists = Test-Path -LiteralPath $targetPath
        if ($exists) {
            $parsed = Parse-ObsidianNote -RawText (Read-Utf8Text -Path $targetPath)
            $fm = $parsed.Frontmatter
            $existingBody = $parsed.Body
        }
        else {
            $fm = [ordered]@{
                Titolo       = $bookTitle
                Genere       = if ($meta -and $meta.bookGenre) { [string]$meta.bookGenre } else { '' }
                Autore       = if ($meta -and $meta.bookAuthor) { [string]$meta.bookAuthor } else { '' }
                Pagine       = if ($meta -and $meta.bookPages) { [string]$meta.bookPages } else { 'N/D' }
                Copertina    = 'copertine\placeholder.png'
                Fonte        = 'Pier''s Library'
                ISBN         = ''
                DataAggiunta = [string]$s.writtenDate
                DataLettura  = [string]$s.writtenDate
                Note         = ''
                Stato        = 'Letto'
                Valutazione  = if ($meta -and $meta.rating) { [string]$meta.rating } else { '' }
                Formato      = 'Fisico'
            }
            $existingBody = ''
        }

        if ($meta) {
            if ((-not $fm.Contains('Pagine')) -or $fm['Pagine'] -in @('', 'N/D') -and $meta.bookPages) {
                $fm['Pagine'] = [string]$meta.bookPages
            }
            if ((-not $fm.Contains('Valutazione')) -or $fm['Valutazione'] -in @('', '0') -and $meta.rating) {
                $fm['Valutazione'] = [string]$meta.rating
            }
            if ((-not $fm.Contains('DataLettura')) -or [string]::IsNullOrWhiteSpace($fm['DataLettura'])) {
                $fm['DataLettura'] = [string]$s.writtenDate
            }
            if ($meta.recommendedIf -and (-not $fm.Contains('ConsigliatoSe') -or [string]::IsNullOrWhiteSpace($fm['ConsigliatoSe']))) {
                $fm['ConsigliatoSe'] = [string]$meta.recommendedIf
            }
        }
        $fm['portfolio_id'] = [string]$s.id
        $fm['portfolio_type'] = 'review'
        if (-not $fm.Contains('publish')) { $fm['publish'] = $true }
        if ($s.title -ne $bookTitle) { $fm['TitoloArticolo'] = [string]$s.title }
        if (-not $fm.Contains('tags')) {
            $fm['tags'] = @('Libri', 'recensione', 'Portfolio')
        }

        $section = @"
## Recensione — Pier's Library

- **Titolo articolo**: $($s.title)
- **Data**: $($s.writtenDate)
- **Collegamenti**: [[Portfolio Hub]] | [[Libreria.base]] | [[Portfolio.base]]

$($s.content)
"@
        $mergedBody = Merge-MarkedSection `
            -ExistingBody $existingBody `
            -StartMarker '<!-- PORTFOLIO-SYNC:START -->' `
            -EndMarker '<!-- PORTFOLIO-SYNC:END -->' `
            -SectionContent $section

        Write-Utf8NoBom -Path $targetPath -Content (Build-ObsidianNote -Frontmatter $fm -Body $mergedBody)
        if ($exists) { $stats.Updated++ } else { $stats.Created++ }
        continue
    }

    $cats = @()
    if ($s.categories) { $cats = @($s.categories | ForEach-Object { [string]$_ }) }
    $isNarm = ($cats -contains 'Adres') -or ($cats -contains 'Narm')

    $safeTitle = ConvertTo-SafeFileName -Name ([string]$s.title)
    if ($isNarm) {
        $storyPath = Join-Path $VaultPath "Narm\Storie\$safeTitle.md"
    }
    elseif ($s.type -eq 'serial' -and $s.series) {
        $safeSeries = ConvertTo-SafeFileName -Name ([string]$s.series)
        $storyPath = Join-Path $VaultPath "Writing\$safeSeries\$safeTitle.md"
    }
    else {
        $storyPath = Join-Path $VaultPath "Writing\Storie originali\$safeTitle.md"
    }

    $storyTags = New-Object System.Collections.ArrayList
    [void]$storyTags.Add('writing')
    [void]$storyTags.Add('Portfolio')
    if ($isNarm) { [void]$storyTags.Add('Narm') }

    $fm = [ordered]@{
        Titolo           = [string]$s.title
        portfolio_id     = [string]$s.id
        portfolio_type   = 'story'
        publish          = $true
        Stato            = 'Pubblicato'
        Tipo             = [string]$s.type
        Serie            = if ($s.series) { [string]$s.series } else { '' }
        Capitolo         = if ($null -ne $s.chapter) { [int]$s.chapter } else { '' }
        DataScrittura    = [string]$s.writtenDate
        DataPubblicazione = [string]$s.publishedDate
        Lingua           = [string]$s.language
        Categorie        = $cats
        tags             = $storyTags.ToArray()
    }

    $headerLinks = if ($isNarm) {
        "[[Narm World.base]] | [[I continenti di Narm]] | [[Portfolio Hub]]"
    }
    else {
        "[[Portfolio Hub]] | [[Portfolio.base]]"
    }

    $storyBody = @"
$headerLinks

$($s.content)
"@

    Save-CreationNote -Path $storyPath -Frontmatter $fm -Body $storyBody
}

# ---------------------------------------------------------------------------
# 4. Export Narm Characters & Weapons -> Narm/Personaggi/ & Narm/Armi/
# ---------------------------------------------------------------------------
foreach ($c in $characters) {
    $safeCharName = ConvertTo-SafeFileName -Name ("$($c.displayNo) - $($c.name)")
    $charPath = Join-Path $VaultPath "Narm\Personaggi\$safeCharName.md"

    $fm = [ordered]@{
        Titolo          = [string]$c.fullName
        Numero          = [string]$c.displayNo
        portfolio_id    = [string]$c.id
        portfolio_type  = 'narm_character'
        Elemento        = [string]$c.element
        Stelle          = [int]$c.stars
        Fazione         = [string]$c.faction
        RuoloIT         = [string]$c.role.it
        RuoloEN         = [string]$c.role.en
        HP              = [int]$c.baseStats.hp
        ATK             = [int]$c.baseStats.attack
        DEF             = [int]$c.baseStats.defense
        SPD             = [int]$c.baseStats.speed
        ArmaPredefinita = [string]$c.defaultWeapon
        Sprite          = [string]$c.spriteUrl
        tags            = @('Narm', 'personaggio', 'Portfolio')
    }

    $body = @"
# $($c.fullName) (#$($c.displayNo))

[[I continenti di Narm]] | [[Armeria di Narm]] | [[Portfolio Hub]]

- **Elemento**: $($c.element) ($($c.stars)★)
- **Ruolo**: $($c.role.it) / $($c.role.en)
- **Fazione**: $($c.faction)
- **Arma predefinita**: ``$($c.defaultWeapon)``
- **Statistiche base**: HP $($c.baseStats.hp) · ATK $($c.baseStats.attack) · DEF $($c.baseStats.defense) · SPD $($c.baseStats.speed)

## Lore

- **IT**: $($c.lore.it)
- **EN**: $($c.lore.en)

## Burst: $($c.burst.name.it) ($($c.burst.name.en))

- **IT**: $($c.burst.description.it)
- **EN**: $($c.burst.description.en)
"@

    Save-CreationNote -Path $charPath -Frontmatter $fm -Body $body
}

$armoryPath = Join-Path $VaultPath 'Narm\Armi\Armeria di Narm.md'
$armoryFm = [ordered]@{
    Titolo         = 'Armeria di Narm'
    portfolio_type = 'narm_weapons'
    TotaleArmi     = $weapons.Count
    tags           = @('Narm', 'armi', 'Portfolio')
}
$armoryRows = New-Object System.Collections.Generic.List[string]
$armoryRows.Add('# Armeria di Narm')
$armoryRows.Add('')
$armoryRows.Add('[[I continenti di Narm]] | [[Portfolio Hub]] | [[Portfolio.base]]')
$armoryRows.Add('')
$armoryRows.Add('| ID | Nome | Bonus | Prezzo | Descrizione |')
$armoryRows.Add('| :--- | :--- | :--- | :--- | :--- |')
foreach ($w in $weapons) {
    $bonuses = @()
    if ($w.PSObject.Properties['attackBonus'] -and $w.attackBonus) { $bonuses += "ATK +$($w.attackBonus)" }
    if ($w.PSObject.Properties['defenseBonus'] -and $w.defenseBonus) { $bonuses += "DEF +$($w.defenseBonus)" }
    if ($w.PSObject.Properties['hpBonus'] -and $w.hpBonus) { $bonuses += "HP +$($w.hpBonus)" }
    if ($w.PSObject.Properties['speedBonus'] -and $w.speedBonus) { $bonuses += "SPD +$($w.speedBonus)" }
    $bonusStr = if ($bonuses.Count -gt 0) { $bonuses -join ', ' } else { '—' }
    $descEscaped = ([string]$w.description).Replace('|', '\|')
    $armoryRows.Add("| ``$($w.id)`` | $($w.name) | $bonusStr | $($w.price) | $descEscaped |")
}
Save-CreationNote -Path $armoryPath -Frontmatter $armoryFm -Body ($armoryRows -join "`n")

# ---------------------------------------------------------------------------
# 5. Create Obsidian Templates -> Portfolio/Templates/
# ---------------------------------------------------------------------------
$templates = @{
    'Portfolio\Templates\Nuova Storia.md' = @"
---
Titolo: "Titolo della storia"
portfolio_id: ""
portfolio_type: "story"
publish: true
Stato: "Bozza"
Tipo: "standalone"
Serie: ""
Capitolo: ""
DataScrittura: "{{date}}"
DataPubblicazione: "{{date}}"
Lingua: "it"
Categorie:
  - "Storie originali"
tags:
  - "writing"
  - "Portfolio"
---
[[Portfolio Hub]] | [[Portfolio.base]]

Scrivi qui il testo della storia...
"@
    'Portfolio\Templates\Nuova Recensione Libro.md' = @"
---
Titolo: ""
Genere: ""
Autore: ""
Pagine: ""
Copertina: "copertine\\placeholder.png"
Fonte: ""
ISBN: ""
DataAggiunta: "{{date}}"
DataLettura: "{{date}}"
Note: ""
Stato: "Letto"
Valutazione: "8/10"
Formato: "Fisico"
ConsigliatoSe: ""
portfolio_id: ""
portfolio_type: "review"
publish: true
TitoloArticolo: "Recensione: "
tags:
  - "Libri"
  - "recensione"
  - "Portfolio"
---
<!-- PORTFOLIO-SYNC:START -->
## Recensione — Pier's Library

Scrivi qui la recensione...

• Consigliato se: 
• Voto: /10
<!-- PORTFOLIO-SYNC:END -->
"@
    'Portfolio\Templates\Nuovo Dev Log.md' = @"
---
Titolo: "Titolo del Dev Log"
portfolio_id: ""
portfolio_type: "analysis"
publish: true
Stato: "Bozza"
Subtitle: ""
Badge: "DEV LOG"
FeaturedLanguage: "Python / Web"
Date: "{{date}}"
ReadTime: "4 min read"
Author: "Pier // PierTube"
HeroStat: ""
HeroStatLabel: ""
PdfUrl: ""
PdfTitle: ""
RCodeUrl: ""
tags:
  - "Portfolio"
  - "research"
---
# Titolo del Dev Log

[[Portfolio Hub]] | [[Portfolio.base]]

## Abstract

Riassunto tecnico...

## Metrics

- **Metrica 1**: Valore

## 1. Sezione Principale

Contenuto della sezione...
"@
    'Portfolio\Templates\Chat Log.md' = @"
---
Titolo: "Chat Session"
Data: "{{date}}"
Strumento: "Antigravity"
Progetto: "Portfolio"
ConversationId: ""
tags:
  - "Portfolio"
  - "chat-log"
---
# Chat Session

[[Portfolio Hub]] | [[Portfolio.base]]

## Obiettivo

...

## Trascrizione / Punti Chiave

- **User**: ...
- **Assistant**: ...
"@
}

foreach ($rel in $templates.Keys) {
    $tplPath = Join-Path $VaultPath $rel
    if (-not (Test-Path -LiteralPath $tplPath) -or $Force) {
        Write-Utf8NoBom -Path $tplPath -Content $templates[$rel]
        $stats.Created++
    }
}

# ---------------------------------------------------------------------------
# 6. Create Portfolio Hub.md & Root Portfolio.base & Update Il piano/Portfolio.md
# ---------------------------------------------------------------------------
$hubPath = Join-Path $VaultPath 'Portfolio\Portfolio Hub.md'
$hubFm = [ordered]@{
    Titolo = 'Portfolio Hub — PierGames & Pier''s Library'
    Repo   = 'https://github.com/PierOmega/Portfolio'
    Live   = 'https://pieromega.github.io/Portfolio/'
    tags   = @('Portfolio', 'MOC')
}
$hubBody = @"
# PierGames & Pier's Library — Vault Hub

- **Live Site (GitHub Pages)**: https://pieromega.github.io/Portfolio/
- **Repository**: https://github.com/PierOmega/Portfolio
- **Local Repo**: ``c:\Users\pier1\Videos\GitHub\Portfolio``

## Vista Unificata

- ![[Portfolio.base]]
- [[Libreria.base]] — Biblioteca e recensioni in ``Libri/``
- [[Narm World.base]] — Worldbuilding in ``Narm/``

## Collegamenti Rapidi

- [[Il piano/Portfolio]] — Roadmap e note di sviluppo
- [[HTML/Atlante del Mondo]] | [[HTML/Space Idle]]
- [[I continenti di Narm]] | [[Armeria di Narm]]

## Workflow di Sincronizzazione

1. **Portfolio → Obsidian**: esegui ``scripts\Sync-PortfolioToObsidian.ps1`` per esportare giochi, analisi, storie, recensioni e lore Narm nel vault.
2. **Obsidian → Portfolio**: modifica o crea note con ``publish: true`` (usando i template in ``Portfolio/Templates/``) ed esegui ``scripts\Publish-ObsidianToPortfolio.ps1`` per aggiornare i JSON in ``retro-arcade-portfolio/data/``.
3. **Chat Logs → Obsidian**: esegui ``scripts\Export-ChatLogsToObsidian.ps1`` per trasformare le sessioni AI in note Markdown dentro ``Portfolio/Chat Logs/``.
4. **Deploy su GitHub Pages**: fai ``git add``, ``git commit`` e ``git push`` su ``main``: il workflow GitHub Actions pubblica automaticamente ``retro-arcade-portfolio/``.
"@
Write-Utf8NoBom -Path $hubPath -Content (Build-ObsidianNote -Frontmatter $hubFm -Body $hubBody)

$basePath = Join-Path $VaultPath 'Portfolio.base'
$baseContent = @"
properties:
  note.Titolo:
    displayName: "Titolo"
  note.portfolio_type:
    displayName: "Tipo"
  note.Stato:
    displayName: "Stato"
  note.Linguaggio:
    displayName: "Linguaggio"
  note.Lingua:
    displayName: "Lingua"
  note.DataScrittura:
    displayName: "Data"
  note.Valutazione:
    displayName: "Voto"
  note.Elemento:
    displayName: "Elemento"
  note.Progetto:
    displayName: "Progetto"

views:
  - type: table
    name: "Creazioni Pubblicate"
    filters:
      and:
        - 'publish == true'
    order:
      - file.name
      - note.portfolio_type
      - note.Stato
      - note.DataScrittura
      - note.Linguaggio
    sort:
      - property: file.mtime
        direction: DESC

  - type: table
    name: "Giochi"
    filters:
      and:
        - 'file.inFolder("Portfolio/Games")'
    order:
      - file.name
      - note.Linguaggio
      - note.Framework
      - note.Genere
      - note.LOC

  - type: table
    name: "Ricerca & Dev Logs"
    filters:
      and:
        - 'file.inFolder("Portfolio/Research")'
    order:
      - file.name
      - note.FeaturedLanguage
      - note.Date
      - note.HeroStat

  - type: table
    name: "Storie"
    filters:
      or:
        - 'file.inFolder("Writing")'
        - 'file.inFolder("Narm/Storie")'
    order:
      - file.name
      - note.Serie
      - note.Capitolo
      - note.DataScrittura
      - note.Lingua
      - note.Stato
    sort:
      - property: note.DataScrittura
        direction: DESC

  - type: table
    name: "Chat Logs"
    filters:
      and:
        - 'file.inFolder("Portfolio/Chat Logs")'
    order:
      - file.name
      - note.Data
      - note.Strumento
      - note.Progetto
    sort:
      - property: note.Data
        direction: DESC

  - type: table
    name: "Personaggi di Narm"
    filters:
      and:
        - 'file.inFolder("Narm/Personaggi")'
    order:
      - note.Numero
      - file.name
      - note.Elemento
      - note.Stelle
      - note.RuoloIT
      - note.Fazione
    sort:
      - property: note.Numero
        direction: ASC
"@
Write-Utf8NoBom -Path $basePath -Content ($baseContent + "`n")

$pianoPortfolioPath = Join-Path $VaultPath 'Il piano\Portfolio.md'
if (Test-Path -LiteralPath $pianoPortfolioPath) {
    $parsedPiano = Parse-ObsidianNote -RawText (Read-Utf8Text -Path $pianoPortfolioPath)
    $syncBlock = @"
### Migrazione GitHub Pages & Vault Sync (2026-12-18)

- Hosting migrato da Render Web Service a **GitHub Pages** (sempre attivo, gratuito): https://pieromega.github.io/Portfolio/
- Vista centralizzata creazioni e chat logs: [[Portfolio Hub]] | [[Portfolio.base]]
"@
    $mergedPianoBody = Merge-MarkedSection `
        -ExistingBody $parsedPiano.Body `
        -StartMarker '<!-- PORTFOLIO-SYNC:START -->' `
        -EndMarker '<!-- PORTFOLIO-SYNC:END -->' `
        -SectionContent $syncBlock
    Write-Utf8NoBom -Path $pianoPortfolioPath -Content (Build-ObsidianNote -Frontmatter $parsedPiano.Frontmatter -Body $mergedPianoBody)
}

Write-Host "Portfolio -> Obsidian sync complete. Created: $($stats.Created), Updated: $($stats.Updated), Skipped: $($stats.Skipped)"
