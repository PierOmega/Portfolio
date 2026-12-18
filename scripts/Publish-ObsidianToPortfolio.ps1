[CmdletBinding()]
param(
    [string]$VaultPath = 'C:\Users\pier1\Projects',
    [string]$PortfolioRoot = '',
    [switch]$DryRun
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
$storiesPath = Join-Path $dataDir 'stories.json'
$analysesPath = Join-Path $dataDir 'analyses.json'
$gamesPath = Join-Path $dataDir 'games.json'

$existingStories = Read-JsonArrayUtf8 -Path $storiesPath
$existingAnalyses = Read-JsonArrayUtf8 -Path $analysesPath
$existingGames = Read-JsonArrayUtf8 -Path $gamesPath

function Build-OrderedMap {
    param([object[]]$Items)
    $map = [ordered]@{}
    foreach ($item in $Items) {
        if ($item.id) {
            $map[[string]$item.id] = $item
        }
    }
    return $map
}

function Get-OrderedValuesArray {
    param([System.Collections.IDictionary]$Map)
    $list = New-Object System.Collections.Generic.List[object]
    foreach ($v in $Map.Values) {
        $list.Add($v)
    }
    return ,$list.ToArray()
}

function Strip-VaultNavHeader {
    param([string]$BodyText)
    $lines = ($BodyText -replace "`r`n", "`n") -split "`n"
    $idx = 0
    while ($idx -lt $lines.Count) {
        $trim = $lines[$idx].Trim()
        if ($trim -eq '' -or $trim -match '^(\[\[[^\]]+\]\](\s*\|\s*)?)+$') {
            $idx++
            continue
        }
        break
    }
    if ($idx -ge $lines.Count) { return '' }
    return (($lines[$idx..($lines.Count - 1)]) -join "`n").Trim()
}

function Extract-ReviewBody {
    param([string]$BodyText)
    $norm = ($BodyText -replace "`r`n", "`n")
    $content = $norm
    if ($norm -match '<!-- PORTFOLIO-SYNC:START -->\n?([\s\S]*?)\n?<!-- PORTFOLIO-SYNC:END -->') {
        $content = $Matches[1]
    }
    elseif ($norm -match '(?m)^##\s+Recensione[^\n]*\n([\s\S]*)$') {
        $content = $Matches[1]
    }

    $lines = $content -split "`n"
    $cleaned = New-Object System.Collections.Generic.List[string]
    $inHeaderMeta = $true
    foreach ($line in $lines) {
        $t = $line.Trim()
        if ($inHeaderMeta) {
            if ($t -eq '' -or $t -match '^##\s+Recensione' -or $t -match '^-\s+\*\*(Titolo articolo|Data|Collegamenti)\*\*:' ) {
                continue
            }
            $inHeaderMeta = $false
        }
        $cleaned.Add($line)
    }
    return (($cleaned -join "`n").Trim())
}

function Parse-MarkdownSections {
    param([string]$BodyText)
    $norm = ($BodyText -replace "`r`n", "`n")
    $lines = $norm -split "`n"
    $sections = [ordered]@{}
    $currentName = '_preamble'
    $buffer = New-Object System.Collections.Generic.List[string]

    foreach ($line in $lines) {
        if ($line -match '^##\s+(.+)$') {
            $sections[$currentName] = (($buffer -join "`n").Trim())
            $currentName = $Matches[1].Trim()
            $buffer = New-Object System.Collections.Generic.List[string]
        }
        else {
            $buffer.Add($line)
        }
    }
    $sections[$currentName] = (($buffer -join "`n").Trim())
    return $sections
}

function Normalize-CompareText {
    param([AllowNull()][string]$Text)
    if ($null -eq $Text) { return '' }
    return (($Text -replace "`r`n", "`n").Trim())
}

$storiesMap = Build-OrderedMap -Items $existingStories
$analysesMap = Build-OrderedMap -Items $existingAnalyses
$gamesMap = Build-OrderedMap -Items $existingGames

$scanFolders = @('Writing', 'Narm', 'Libri', 'Portfolio\Games', 'Portfolio\Research')
$candidateFiles = New-Object System.Collections.Generic.List[System.IO.FileInfo]
foreach ($rel in $scanFolders) {
    $dir = Join-Path $VaultPath $rel
    if (Test-Path -LiteralPath $dir) {
        Get-ChildItem -LiteralPath $dir -Filter '*.md' -Recurse -File | ForEach-Object {
            $candidateFiles.Add($_)
        }
    }
}

$counts = [ordered]@{
    StoriesUpdated = 0
    AnalysesUpdated = 0
    GamesUpdated = 0
    NotesLinked = 0
}

foreach ($file in $candidateFiles) {
    $raw = Read-Utf8Text -Path $file.FullName
    $parsed = Parse-ObsidianNote -RawText $raw
    $fm = $parsed.Frontmatter

    if (-not $fm.Contains('publish')) { continue }
    $pubVal = ([string]$fm['publish']).ToLowerInvariant()
    if ($pubVal -ne 'true') { continue }
    if (-not $fm.Contains('portfolio_type')) { continue }

    $ptype = ([string]$fm['portfolio_type']).ToLowerInvariant()
    $title = if ($fm.Contains('Titolo') -and -not [string]::IsNullOrWhiteSpace($fm['Titolo'])) {
        [string]$fm['Titolo']
    }
    else {
        $file.BaseName
    }

    $id = if ($fm.Contains('portfolio_id') -and -not [string]::IsNullOrWhiteSpace($fm['portfolio_id'])) {
        [string]$fm['portfolio_id']
    }
    else {
        ConvertTo-SlugId -Text $title
    }

    $needsNoteWriteback = $false
    if (-not $fm.Contains('portfolio_id') -or [string]::IsNullOrWhiteSpace($fm['portfolio_id'])) {
        $fm['portfolio_id'] = $id
        $needsNoteWriteback = $true
    }
    if ($fm.Contains('Stato') -and $fm['Stato'] -eq 'Bozza') {
        $fm['Stato'] = 'Pubblicato'
        $needsNoteWriteback = $true
    }

    if ($ptype -in @('story', 'review')) {
        $existing = if ($storiesMap.Contains($id)) { $storiesMap[$id] } else { $null }
        $storyBody = if ($ptype -eq 'review') {
            Extract-ReviewBody -BodyText $parsed.Body
        }
        else {
            Strip-VaultNavHeader -BodyText $parsed.Body
        }
        if ([string]::IsNullOrWhiteSpace($storyBody)) { continue }

        $articleTitle = if ($ptype -eq 'review' -and $fm.Contains('TitoloArticolo') -and -not [string]::IsNullOrWhiteSpace($fm['TitoloArticolo'])) {
            [string]$fm['TitoloArticolo']
        }
        elseif ($ptype -eq 'review' -and -not $title.StartsWith('Recensione:')) {
            "Recensione: $title"
        }
        else {
            $title
        }

        $writtenDate = if ($fm.Contains('DataScrittura') -and -not [string]::IsNullOrWhiteSpace($fm['DataScrittura'])) {
            [string]$fm['DataScrittura']
        }
        elseif ($fm.Contains('DataLettura') -and -not [string]::IsNullOrWhiteSpace($fm['DataLettura'])) {
            [string]$fm['DataLettura']
        }
        elseif ($existing -and $existing.writtenDate) {
            [string]$existing.writtenDate
        }
        else {
            (Get-Date -Format 'yyyy-MM-dd')
        }

        $publishedDate = if ($fm.Contains('DataPubblicazione') -and -not [string]::IsNullOrWhiteSpace($fm['DataPubblicazione'])) {
            [string]$fm['DataPubblicazione']
        }
        elseif ($existing -and $existing.publishedDate) {
            [string]$existing.publishedDate
        }
        else {
            $writtenDate
        }

        $writtenTimestamp = if ($existing -and $existing.writtenTimestamp -and $existing.writtenDate -eq $writtenDate) {
            [string]$existing.writtenTimestamp
        }
        else {
            "${writtenDate}T12:00:00.000Z"
        }

        $metrics = Get-WordCountAndReadTime -Text $storyBody
        $excerptBase = ($storyBody -replace '\s+', ' ').Trim()
        $excerpt = if ($excerptBase.Length -gt 240) { $excerptBase.Substring(0, 237).TrimEnd() + '…' } else { $excerptBase }

        $contentChanged = (-not $existing) -or ((Normalize-CompareText -Text $existing.content) -ne (Normalize-CompareText -Text $storyBody))
        $html = if (-not $contentChanged -and $existing.contentHtml) {
            [string]$existing.contentHtml
        }
        else {
            ConvertTo-HtmlParagraphs -MarkdownText $storyBody -Signature 'Pier Omega'
        }

        $categories = if ($ptype -eq 'review') {
            @('Recensione')
        }
        elseif ($fm.Contains('Categorie') -and $fm['Categorie'] -is [System.Collections.IList] -and $fm['Categorie'].Count -gt 0) {
            @($fm['Categorie'] | ForEach-Object { [string]$_ })
        }
        elseif ($existing -and $existing.categories) {
            @($existing.categories | ForEach-Object { [string]$_ })
        }
        else {
            @('Storie originali')
        }

        $seriesVal = if ($fm.Contains('Serie') -and -not [string]::IsNullOrWhiteSpace($fm['Serie'])) { [string]$fm['Serie'] } else { $null }
        $chapterVal = if ($fm.Contains('Capitolo') -and -not [string]::IsNullOrWhiteSpace([string]$fm['Capitolo'])) { [int]$fm['Capitolo'] } else { $null }
        $storyType = if ($ptype -eq 'review') {
            'review'
        }
        elseif ($fm.Contains('Tipo') -and -not [string]::IsNullOrWhiteSpace($fm['Tipo'])) {
            [string]$fm['Tipo']
        }
        elseif ($null -ne $seriesVal) {
            'serial'
        }
        else {
            'standalone'
        }

        $lang = if ($fm.Contains('Lingua') -and -not [string]::IsNullOrWhiteSpace($fm['Lingua'])) {
            [string]$fm['Lingua']
        }
        elseif ($existing -and $existing.language) {
            [string]$existing.language
        }
        else {
            'it'
        }

        $reviewMeta = $null
        if ($ptype -eq 'review') {
            $reviewMeta = [ordered]@{
                bookTitle     = $title
                bookAuthor    = if ($fm.Contains('Autore')) { [string]$fm['Autore'] } else { '' }
                bookGenre     = if ($fm.Contains('Genere')) { [string]$fm['Genere'] } else { '' }
                bookPages     = if ($fm.Contains('Pagine')) { [string]$fm['Pagine'] } else { 'N/D' }
                rating        = if ($fm.Contains('Valutazione')) { [string]$fm['Valutazione'] } else { '' }
                recommendedIf = if ($fm.Contains('ConsigliatoSe')) { [string]$fm['ConsigliatoSe'] } else { '' }
            }
        }

        $storyObj = [ordered]@{
            id               = $id
            title            = $articleTitle
            type             = $storyType
            series           = $seriesVal
            chapter          = $chapterVal
            writtenDate      = $writtenDate
            publishedDate    = $publishedDate
            writtenTimestamp = $writtenTimestamp
            categories       = $categories
            excerpt          = $excerpt
            content          = $storyBody
            contentHtml      = $html
            reviewMeta       = $reviewMeta
            wordCount        = $metrics.WordCount
            readTime         = $metrics.ReadTime
            language         = $lang
        }

        if ($contentChanged -or -not $existing -or ($existing.title -ne $articleTitle)) {
            $storiesMap[$id] = [pscustomobject]$storyObj
            $counts.StoriesUpdated++
        }
    }
    elseif ($ptype -eq 'analysis') {
        $existing = if ($analysesMap.Contains($id)) { $analysesMap[$id] } else { $null }
        $secsMap = Parse-MarkdownSections -BodyText $parsed.Body

        $abstract = if ($secsMap.Contains('Abstract')) { $secsMap['Abstract'] } elseif ($existing) { [string]$existing.abstract } else { '' }

        $metricsList = New-Object System.Collections.Generic.List[object]
        if ($secsMap.Contains('Metrics')) {
            foreach ($line in ($secsMap['Metrics'] -split "`n")) {
                if ($line -match '^\s*-\s+\*\*(.+?)\*\*:\s*(.+)$') {
                    $metricsList.Add([pscustomobject]@{
                        label = $Matches[1].Trim()
                        value = $Matches[2].Trim()
                    })
                }
            }
        }
        elseif ($existing -and $existing.metrics) {
            foreach ($m in $existing.metrics) { $metricsList.Add($m) }
        }

        $existingSecByHeading = @{}
        if ($existing -and $existing.sections) {
            foreach ($es in $existing.sections) {
                $existingSecByHeading[[string]$es.heading] = $es
            }
        }

        $contentSections = New-Object System.Collections.Generic.List[object]
        foreach ($key in $secsMap.Keys) {
            if ($key -in @('_preamble', 'Abstract', 'Metrics')) { continue }
            $rawSecText = $secsMap[$key]
            $textLines = New-Object System.Collections.Generic.List[string]
            foreach ($l in ($rawSecText -split "`n")) {
                if ($l -match '^\s*-\s+(Image|Caption):') { continue }
                $textLines.Add($l)
            }
            $cleanSecContent = ($textLines -join "`n").Trim()
            $secObj = [ordered]@{
                heading = $key
                content = $cleanSecContent
            }
            if ($existingSecByHeading.ContainsKey($key)) {
                $oldSec = $existingSecByHeading[$key]
                if ($oldSec.PSObject.Properties['image'] -and $oldSec.image) { $secObj['image'] = $oldSec.image }
                if ($oldSec.PSObject.Properties['caption'] -and $oldSec.caption) { $secObj['caption'] = $oldSec.caption }
                if ($oldSec.PSObject.Properties['images'] -and $oldSec.images) { $secObj['images'] = $oldSec.images }
            }
            $contentSections.Add([pscustomobject]$secObj)
        }

        $tagsOut = @()
        if ($fm.Contains('tags') -and $fm['tags'] -is [System.Collections.IList]) {
            $tagsOut = @($fm['tags'] | Where-Object { $_ -notin @('Portfolio', 'research') } | ForEach-Object { [string]$_ })
        }

        $analysisObj = [ordered]@{
            id               = $id
            title            = $title
            subtitle         = if ($fm.Contains('Subtitle')) { [string]$fm['Subtitle'] } else { '' }
            badge            = if ($fm.Contains('Badge')) { [string]$fm['Badge'] } else { 'DEV LOG' }
            featuredLanguage = if ($fm.Contains('FeaturedLanguage')) { [string]$fm['FeaturedLanguage'] } else { '' }
            date             = if ($fm.Contains('Date')) { [string]$fm['Date'] } else { (Get-Date -Format 'MMM d, yyyy') }
            readTime         = if ($fm.Contains('ReadTime')) { [string]$fm['ReadTime'] } else { '4 min read' }
            author           = if ($fm.Contains('Author')) { [string]$fm['Author'] } else { 'Pier // PierTube' }
            heroStat         = if ($fm.Contains('HeroStat')) { [string]$fm['HeroStat'] } else { '' }
            heroStatLabel    = if ($fm.Contains('HeroStatLabel')) { [string]$fm['HeroStatLabel'] } else { '' }
        }
        if ($fm.Contains('DataAttribution') -and $fm['DataAttribution']) { $analysisObj['dataAttribution'] = [string]$fm['DataAttribution'] }
        if ($fm.Contains('JokeDisclaimer') -and $fm['JokeDisclaimer']) { $analysisObj['jokeDisclaimer'] = [string]$fm['JokeDisclaimer'] }
        if ($fm.Contains('PdfUrl') -and $fm['PdfUrl']) { $analysisObj['pdfUrl'] = [string]$fm['PdfUrl'] }
        if ($fm.Contains('PdfTitle') -and $fm['PdfTitle']) { $analysisObj['pdfTitle'] = [string]$fm['PdfTitle'] }
        if ($fm.Contains('RCodeUrl') -and $fm['RCodeUrl']) { $analysisObj['rCodeUrl'] = [string]$fm['RCodeUrl'] }
        $analysisObj['abstract'] = $abstract
        $analysisObj['metrics'] = $metricsList.ToArray()
        $analysisObj['sections'] = $contentSections.ToArray()
        $analysisObj['tags'] = [string[]]$tagsOut

        $oldJson = if ($existing) { ConvertTo-Json -InputObject $existing -Depth 10 -Compress } else { '' }
        $newJson = ConvertTo-Json -InputObject ([pscustomobject]$analysisObj) -Depth 10 -Compress
        if ($oldJson -ne $newJson) {
            $analysesMap[$id] = [pscustomobject]$analysisObj
            $counts.AnalysesUpdated++
        }
    }
    elseif ($ptype -eq 'game') {
        $existing = if ($gamesMap.Contains($id)) { $gamesMap[$id] } else { $null }
        $secsMap = Parse-MarkdownSections -BodyText $parsed.Body

        $specsObj = [ordered]@{}
        if ($secsMap.Contains('Technical Specs')) {
            foreach ($line in ($secsMap['Technical Specs'] -split "`n")) {
                if ($line -match '^\s*-\s+\*\*(.+?)\*\*:\s*(.+)$') {
                    $specsObj[$Matches[1].Trim()] = $Matches[2].Trim()
                }
            }
        }
        elseif ($existing -and $existing.specs) {
            foreach ($p in $existing.specs.PSObject.Properties) {
                $specsObj[$p.Name] = $p.Value
            }
        }

        $ratingParsed = if ($fm.Contains('Rating') -and $fm['Rating'] -ne '') { [double]$fm['Rating'] } elseif ($existing) { [double]$existing.rating } else { 5.0 }
        $ratingOut = if ($existing -and [double]$existing.rating -eq $ratingParsed) { $existing.rating } else { $ratingParsed }

        $descVal = if ($secsMap.Contains('Description')) { $secsMap['Description'] } elseif ($existing) { [string]$existing.description } else { '' }
        $ctrlVal = if ($secsMap.Contains('Controls')) { $secsMap['Controls'] } elseif ($existing) { [string]$existing.controls } else { '' }
        if ($existing -and (Normalize-CompareText -Text $existing.description) -eq (Normalize-CompareText -Text $descVal)) {
            $descVal = [string]$existing.description
        }
        if ($existing -and (Normalize-CompareText -Text $existing.controls) -eq (Normalize-CompareText -Text $ctrlVal)) {
            $ctrlVal = [string]$existing.controls
        }

        $gameObj = [ordered]@{
            id          = $id
            title       = $title
            tagline     = if ($fm.Contains('Tagline')) { [string]$fm['Tagline'] } else { '' }
            language    = if ($fm.Contains('Linguaggio')) { [string]$fm['Linguaggio'] } else { 'HTML' }
            framework   = if ($fm.Contains('Framework')) { [string]$fm['Framework'] } else { '' }
            genre       = if ($fm.Contains('Genere')) { [string]$fm['Genere'] } else { '' }
            badge       = if ($fm.Contains('Badge')) { [string]$fm['Badge'] } else { 'NEW RELEASE' }
            year        = if ($fm.Contains('Anno') -and $fm['Anno'] -ne '') { [int]$fm['Anno'] } else { (Get-Date).Year }
            rating      = $ratingOut
            ratingCount = if ($fm.Contains('RatingCount') -and $fm['RatingCount'] -ne '') { [int]$fm['RatingCount'] } elseif ($existing) { [int]$existing.ratingCount } else { 1 }
            plays       = if ($fm.Contains('Plays') -and $fm['Plays'] -ne '') { [int]$fm['Plays'] } elseif ($existing) { [int]$existing.plays } else { 0 }
            loc         = if ($fm.Contains('LOC') -and $fm['LOC'] -ne '') { [int]$fm['LOC'] } else { 0 }
            github      = if ($fm.Contains('GitHub')) { [string]$fm['GitHub'] } else { 'https://github.com/PierOmega/Portfolio' }
            path        = if ($fm.Contains('PlayPath')) { [string]$fm['PlayPath'] } else { '' }
            description = $descVal
            controls    = $ctrlVal
            specs       = [pscustomobject]$specsObj
            color       = if ($fm.Contains('Color')) { [string]$fm['Color'] } else { '#22c55e' }
            icon        = if ($fm.Contains('Icon')) { [string]$fm['Icon'] } else { '' }
        }

        $oldJson = if ($existing) { ConvertTo-Json -InputObject $existing -Depth 10 -Compress } else { '' }
        $newJson = ConvertTo-Json -InputObject ([pscustomobject]$gameObj) -Depth 10 -Compress
        if ($oldJson -ne $newJson) {
            $gamesMap[$id] = [pscustomobject]$gameObj
            $counts.GamesUpdated++
        }
    }

    if ($needsNoteWriteback -and -not $DryRun) {
        Write-Utf8NoBom -Path $file.FullName -Content (Build-ObsidianNote -Frontmatter $fm -Body $parsed.Body)
        $counts.NotesLinked++
    }
}

if (-not $DryRun) {
    if ($counts.StoriesUpdated -gt 0) {
        Write-CleanJsonUtf8 -Path $storiesPath -Data (Get-OrderedValuesArray -Map $storiesMap) -Depth 10
    }
    if ($counts.AnalysesUpdated -gt 0) {
        Write-CleanJsonUtf8 -Path $analysesPath -Data (Get-OrderedValuesArray -Map $analysesMap) -Depth 10
    }
    if ($counts.GamesUpdated -gt 0) {
        Write-CleanJsonUtf8 -Path $gamesPath -Data (Get-OrderedValuesArray -Map $gamesMap) -Depth 10
    }
}

Write-Host ("Obsidian -> Portfolio publish complete" + ($(if ($DryRun) { ' (DRY RUN)' } else { '' })) + ": Stories=$($counts.StoriesUpdated), Analyses=$($counts.AnalysesUpdated), Games=$($counts.GamesUpdated), NotesLinked=$($counts.NotesLinked)")
