[CmdletBinding()]
param(
    [string]$VaultPath = 'C:\Users\pier1\Projects',
    [string]$BrainRoot = (Join-Path $env:USERPROFILE '.gemini\antigravity\brain'),
    [string]$ConversationId = '',
    [string]$SubFolder = 'Portfolio\Chat Logs',
    [string]$Progetto = 'Portfolio',
    [string]$Strumento = 'Antigravity',
    [string]$Title = '',
    [string]$InputFile = '',
    [switch]$FromClipboard,
    [switch]$IncludeToolSteps,
    [switch]$IncludeSubagents,
    [switch]$AllProjects,
    [switch]$Force
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

. (Join-Path $PSScriptRoot 'ObsidianSyncHelpers.ps1')

if (-not (Test-Path -LiteralPath $VaultPath)) {
    throw "Obsidian vault not found at: $VaultPath"
}

$targetDir = Join-Path $VaultPath $SubFolder
if (-not (Test-Path -LiteralPath $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}

function Clean-UserRequestText {
    param([string]$RawContent)
    $text = $RawContent
    if ($text -match '<USER_REQUEST>\s*([\s\S]*?)\s*</USER_REQUEST>') {
        $text = $Matches[1]
    }
    $text = [Regex]::Replace($text, '<ADDITIONAL_METADATA>[\s\S]*?</ADDITIONAL_METADATA>', '')
    $text = [Regex]::Replace($text, '<USER_SETTINGS_CHANGE>[\s\S]*?</USER_SETTINGS_CHANGE>', '')
    return $text.Trim()
}

function Get-ShortChatTitle {
    param([string]$SeedText, [string]$Fallback)
    $line = (($SeedText -replace "`r`n", "`n") -split "`n" | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | Select-Object -First 1)
    if ([string]::IsNullOrWhiteSpace($line)) { return $Fallback }
    $clean = $line -replace '@\[[^\]]+\]', '' -replace '\s+', ' '
    $clean = $clean.Trim()
    if ($clean.Length -gt 58) {
        $clean = $clean.Substring(0, 58).TrimEnd()
    }
    return (ConvertTo-SafeFileName -Name $clean)
}

function Export-SingleAntigravitySession {
    param([System.IO.DirectoryInfo]$SessionDir)

    $logsDir = Join-Path $SessionDir.FullName '.system_generated\logs'
    $fullLog = Join-Path $logsDir 'transcript_full.jsonl'
    $compactLog = Join-Path $logsDir 'transcript.jsonl'
    $logFile = if (Test-Path -LiteralPath $fullLog) { $fullLog } elseif (Test-Path -LiteralPath $compactLog) { $compactLog } else { $null }
    if (-not $logFile) { return $null }

    $lines = Get-Content -LiteralPath $logFile -Encoding UTF8
    if (-not $lines -or $lines.Count -eq 0) { return $null }

    $turns = New-Object System.Collections.Generic.List[object]
    $firstDate = ''
    $models = New-Object System.Collections.Generic.List[string]
    $fullTextForFilter = New-Object System.Text.StringBuilder

    foreach ($rawLine in $lines) {
        if ([string]::IsNullOrWhiteSpace($rawLine)) { continue }
        $entry = $rawLine | ConvertFrom-Json
        if (-not $firstDate -and $entry.PSObject.Properties['created_at'] -and $entry.created_at) {
            $dtLocal = [DateTimeOffset]::Parse([string]$entry.created_at).ToLocalTime()
            $firstDate = $dtLocal.ToString('yyyy-MM-dd')
        }
        if ($entry.PSObject.Properties['model'] -and $entry.model) {
            $mName = [string]$entry.model
            if (-not $models.Contains($mName)) {
                $models.Add($mName)
            }
        }

        if ($entry.source -eq 'USER_EXPLICIT' -and $entry.type -eq 'USER_INPUT' -and $entry.content) {
            $userMsg = Clean-UserRequestText -RawContent ([string]$entry.content)
            if (-not [string]::IsNullOrWhiteSpace($userMsg)) {
                [void]$fullTextForFilter.AppendLine($userMsg)
                $turns.Add([pscustomobject]@{
                    Role      = 'User'
                    Timestamp = [string]$entry.created_at
                    Text      = $userMsg
                })
            }
        }
        elseif ($entry.source -eq 'MODEL' -and $entry.type -eq 'PLANNER_RESPONSE') {
            $hasTools = ($entry.PSObject.Properties['tool_calls'] -and $null -ne $entry.tool_calls -and @($entry.tool_calls).Count -gt 0)
            if (-not $hasTools -and $entry.PSObject.Properties['content'] -and -not [string]::IsNullOrWhiteSpace($entry.content)) {
                $assistantMsg = ([string]$entry.content).Trim()
                [void]$fullTextForFilter.AppendLine($assistantMsg)
                $turns.Add([pscustomobject]@{
                    Role      = 'Assistant'
                    Timestamp = [string]$entry.created_at
                    Text      = $assistantMsg
                })
            }
            elseif ($IncludeToolSteps -and $hasTools) {
                $toolNames = (@($entry.tool_calls | ForEach-Object { $_.name }) -join ', ')
                $turns.Add([pscustomobject]@{
                    Role      = 'Tools'
                    Timestamp = [string]$entry.created_at
                    Text      = "Executed tools: ``$toolNames``"
                })
            }
        }
    }

    if ($turns.Count -eq 0) { return $null }
    $userTurnCount = @($turns | Where-Object { $_.Role -eq 'User' }).Count
    if (-not $IncludeSubagents -and $userTurnCount -eq 0) { return $null }

    $combined = $fullTextForFilter.ToString()
    if (-not $AllProjects -and [string]::IsNullOrWhiteSpace($ConversationId)) {
        if ($combined -notmatch 'Portfolio|PierGames|retro-arcade|Narm|Pier''s Library|github\.io|Render|Obsidian|Tree Meteors|Gladiators Arena|Cyber Cipher|Elara|PierTube|Stanza Omega|server\.py') {
            return $null
        }
    }

    if (-not $firstDate) { $firstDate = $SessionDir.LastWriteTime.ToString('yyyy-MM-dd') }
    $firstUser = ($turns | Where-Object { $_.Role -eq 'User' } | Select-Object -First 1)
    $noteTitle = if (-not [string]::IsNullOrWhiteSpace($Title) -and $ConversationId) {
        $Title
    }
    elseif ($firstUser) {
        Get-ShortChatTitle -SeedText $firstUser.Text -Fallback "Chat $($SessionDir.Name.Substring(0, 8))"
    }
    else {
        "Chat $($SessionDir.Name.Substring(0, 8))"
    }

    $shortId = $SessionDir.Name.Substring(0, [Math]::Min(8, $SessionDir.Name.Length))
    $fileName = ConvertTo-SafeFileName -Name "$firstDate - $noteTitle ($shortId).md"
    $outPath = Join-Path $targetDir $fileName

    if ((Test-Path -LiteralPath $outPath) -and -not $Force) {
        # Update existing exported chat log if the session gained new turns
    }

    $fm = [ordered]@{
        Titolo         = $noteTitle
        Data           = $firstDate
        Strumento      = $Strumento
        Modelli        = $models.ToArray()
        Progetto       = $Progetto
        ConversationId = $SessionDir.Name
        Turni          = $turns.Count
        tags           = @($Progetto, 'chat-log')
    }

    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine("# $noteTitle")
    [void]$sb.AppendLine("")
    [void]$sb.AppendLine("[[Portfolio Hub]] | [[Portfolio.base]]")
    [void]$sb.AppendLine("")
    [void]$sb.AppendLine("> Sessione ``$($SessionDir.Name)`` del **$firstDate**")
    [void]$sb.AppendLine("")

    foreach ($t in $turns) {
        $timeLabel = ''
        if ($t.Timestamp) {
            try {
                $timeLabel = [DateTimeOffset]::Parse([string]$t.Timestamp).ToLocalTime().ToString('HH:mm')
            } catch {
                if ($t.Timestamp.Length -ge 16) { $timeLabel = $t.Timestamp.Substring(11, 5) + ' UTC' }
            }
        }
        $header = if ($timeLabel) { "## $($t.Role) ($timeLabel)" } else { "## $($t.Role)" }
        [void]$sb.AppendLine($header)
        [void]$sb.AppendLine("")
        [void]$sb.AppendLine($t.Text)
        [void]$sb.AppendLine("")
    }

    Write-Utf8NoBom -Path $outPath -Content (Build-ObsidianNote -Frontmatter $fm -Body $sb.ToString())
    return $outPath
}

# Mode A: Manual text import (-InputFile or -FromClipboard) for ChatGPT / Gemini Web / Claude chats
if (-not [string]::IsNullOrWhiteSpace($InputFile) -or $FromClipboard) {
    $rawChat = if ($FromClipboard) {
        Get-Clipboard -Raw
    }
    else {
        Read-Utf8Text -Path $InputFile
    }
    if ([string]::IsNullOrWhiteSpace($rawChat)) {
        throw "No chat content found to import."
    }
    $today = Get-Date -Format 'yyyy-MM-dd'
    $noteTitle = if (-not [string]::IsNullOrWhiteSpace($Title)) {
        $Title
    }
    elseif (-not [string]::IsNullOrWhiteSpace($InputFile)) {
        [System.IO.Path]::GetFileNameWithoutExtension($InputFile)
    }
    else {
        Get-ShortChatTitle -SeedText $rawChat -Fallback "Chat Note $today"
    }
    $fileName = ConvertTo-SafeFileName -Name "$today - $noteTitle.md"
    $outPath = Join-Path $targetDir $fileName

    $fm = [ordered]@{
        Titolo    = $noteTitle
        Data      = $today
        Strumento = $Strumento
        Progetto  = $Progetto
        tags      = @($Progetto, 'chat-log')
    }
    $body = @"
# $noteTitle

[[Portfolio Hub]] | [[Portfolio.base]]

$($rawChat.Trim())
"@
    Write-Utf8NoBom -Path $outPath -Content (Build-ObsidianNote -Frontmatter $fm -Body $body)
    Write-Host "Imported chat note: $outPath"
    exit 0
}

# Mode B: Export Antigravity conversation transcript(s)
if (-not (Test-Path -LiteralPath $BrainRoot)) {
    throw "Antigravity brain folder not found at: $BrainRoot"
}

$exported = New-Object System.Collections.Generic.List[string]
$sessionDirs = if (-not [string]::IsNullOrWhiteSpace($ConversationId)) {
    $single = Join-Path $BrainRoot $ConversationId
    if (-not (Test-Path -LiteralPath $single)) { throw "Conversation folder not found: $single" }
    @(Get-Item -LiteralPath $single)
}
else {
    @(Get-ChildItem -LiteralPath $BrainRoot -Directory | Where-Object { $_.Name -ne 'tempmediaStorage' })
}

foreach ($dir in $sessionDirs) {
    try {
        $res = Export-SingleAntigravitySession -SessionDir $dir
        if ($res) { $exported.Add($res) }
    }
    catch {
        # Skip sessions inaccessible in restricted environments or malformed files
        Write-Verbose "Skipped $($dir.Name): $($_.Exception.Message)"
    }
}

Write-Host "Chat logs exported to Obsidian ($targetDir): $($exported.Count) file(s)"
foreach ($p in $exported) {
    Write-Host " - $p"
}
