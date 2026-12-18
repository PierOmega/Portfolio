Set-StrictMode -Version Latest

function Write-Utf8NoBom {
    param(
        [Parameter(Mandatory = $true)][string]$Path,
        [AllowEmptyString()][string]$Content = ''
    )
    $parent = Split-Path -Parent $Path
    if ($parent -and -not (Test-Path -LiteralPath $parent)) {
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
    }
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($Path, $Content, $utf8NoBom)
}

function Read-Utf8Text {
    param([Parameter(Mandatory = $true)][string]$Path)
    return [System.IO.File]::ReadAllText($Path, (New-Object System.Text.UTF8Encoding($false)))
}

function Read-JsonUtf8 {
    param([Parameter(Mandatory = $true)][string]$Path)
    $raw = Read-Utf8Text -Path $Path
    return $raw | ConvertFrom-Json
}

function Read-JsonArrayUtf8 {
    param([Parameter(Mandatory = $true)][string]$Path)
    $parsed = Read-JsonUtf8 -Path $Path
    $list = New-Object System.Collections.Generic.List[object]
    if ($null -ne $parsed) {
        if ($parsed -is [System.Array]) {
            foreach ($item in $parsed) { $list.Add($item) }
        }
        else {
            $list.Add($parsed)
        }
    }
    return ,$list.ToArray()
}

function Write-CleanJsonUtf8 {
    param(
        [Parameter(Mandatory = $true)][string]$Path,
        [Parameter(Mandatory = $true)]$Data,
        [int]$Depth = 10
    )
    $json = ConvertTo-Json -InputObject $Data -Depth $Depth
    # Unescape non-ASCII \uXXXX sequences while keeping ASCII control/quote/bracket escapes safe
    $clean = [System.Text.RegularExpressions.Regex]::Replace(
        $json,
        '\\u([0-9a-fA-F]{4})',
        {
            param($m)
            $code = [int]('0x' + $m.Groups[1].Value)
            if ($code -ge 0x80) {
                return [char]$code
            }
            if ($code -eq 0x26 -or $code -eq 0x3c -or $code -eq 0x3e -or $code -eq 0x27) {
                return [char]$code
            }
            return $m.Value
        }
    )
    Write-Utf8NoBom -Path $Path -Content ($clean + "`n")
}

function ConvertTo-SafeFileName {
    param([Parameter(Mandatory = $true)][string]$Name)
    $safe = $Name -replace '[<>:"/\\|?*]', '-'
    $safe = $safe -replace '\s+', ' '
    $safe = $safe.Trim().TrimEnd('.')
    if ([string]::IsNullOrWhiteSpace($safe)) {
        return 'untitled'
    }
    return $safe
}

function ConvertTo-SlugId {
    param([Parameter(Mandatory = $true)][string]$Text)
    $normalized = $Text.Normalize([System.Text.NormalizationForm]::FormD)
    $sb = New-Object System.Text.StringBuilder
    foreach ($ch in $normalized.ToCharArray()) {
        $cat = [System.Globalization.CharUnicodeInfo]::GetUnicodeCategory($ch)
        if ($cat -ne [System.Globalization.UnicodeCategory]::NonSpacingMark) {
            [void]$sb.Append($ch)
        }
    }
    $ascii = $sb.ToString().ToLowerInvariant()
    $slug = [System.Text.RegularExpressions.Regex]::Replace($ascii, '[^a-z0-9]+', '-')
    $slug = $slug.Trim('-')
    if ([string]::IsNullOrWhiteSpace($slug)) {
        return 'item-' + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
    }
    return $slug
}

function Format-YamlScalar {
    param([AllowNull()]$Value)
    if ($null -eq $Value) {
        return '""'
    }
    if ($Value -is [bool]) {
        return ($Value.ToString().ToLowerInvariant())
    }
    if ($Value -is [int] -or $Value -is [long] -or $Value -is [double] -or $Value -is [decimal]) {
        return $Value.ToString([System.Globalization.CultureInfo]::InvariantCulture)
    }
    $str = [string]$Value
    if ($str -eq '') {
        return '""'
    }
    $escaped = $str.Replace('\', '\\').Replace('"', '\"').Replace("`r", '').Replace("`n", '\n')
    return '"' + $escaped + '"'
}

function Unquote-YamlScalar {
    param([string]$Raw)
    $s = $Raw.Trim()
    if ($s.Length -ge 2 -and $s.StartsWith('"') -and $s.EndsWith('"')) {
        $inner = $s.Substring(1, $s.Length - 2)
        $inner = $inner.Replace('\n', "`n").Replace('\"', '"').Replace('\\', '\')
        return $inner
    }
    if ($s.Length -ge 2 -and $s.StartsWith("'") -and $s.EndsWith("'")) {
        return $s.Substring(1, $s.Length - 2).Replace("''", "'")
    }
    return $s
}

function Parse-ObsidianNote {
    param([AllowEmptyString()][string]$RawText = '')

    $fm = [ordered]@{}
    $normalized = $RawText -replace "`r`n", "`n"
    $body = $normalized

    if ($normalized -match '^---\n([\s\S]*?)\n---\n?([\s\S]*)$') {
        $yamlBlock = $Matches[1]
        $body = $Matches[2]
        $lines = $yamlBlock -split "`n"
        $currentKey = $null

        foreach ($line in $lines) {
            if ([string]::IsNullOrWhiteSpace($line) -or $line.TrimStart().StartsWith('#')) {
                continue
            }
            if ($line -match '^\s+-\s*(.*)$' -and $null -ne $currentKey) {
                $item = Unquote-YamlScalar -Raw $Matches[1]
                if ($fm[$currentKey] -isnot [System.Collections.IList]) {
                    $fm[$currentKey] = New-Object System.Collections.ArrayList
                }
                [void]$fm[$currentKey].Add($item)
            }
            elseif ($line -match '^([A-Za-z0-9_-]+):\s*(.*)$') {
                $currentKey = $Matches[1]
                $valRaw = $Matches[2].Trim()
                if ($valRaw -eq '') {
                    $fm[$currentKey] = ''
                }
                elseif ($valRaw -match '^\[(.*)\]$') {
                    $arr = New-Object System.Collections.ArrayList
                    $inner = $Matches[1].Trim()
                    if ($inner -ne '') {
                        foreach ($part in ($inner -split ',')) {
                            $cleanPart = Unquote-YamlScalar -Raw $part
                            if ($cleanPart -ne '') {
                                [void]$arr.Add($cleanPart)
                            }
                        }
                    }
                    $fm[$currentKey] = $arr
                }
                else {
                    $fm[$currentKey] = Unquote-YamlScalar -Raw $valRaw
                }
            }
        }
    }

    return [pscustomobject]@{
        Frontmatter = $fm
        Body        = $body.TrimStart("`n")
    }
}

function Build-ObsidianNote {
    param(
        [Parameter(Mandatory = $true)][System.Collections.IDictionary]$Frontmatter,
        [AllowEmptyString()][string]$Body = ''
    )

    $lines = New-Object System.Collections.Generic.List[string]
    $lines.Add('---')

    foreach ($key in $Frontmatter.Keys) {
        $val = $Frontmatter[$key]
        if ($val -is [System.Collections.IEnumerable] -and $val -isnot [string]) {
            $items = New-Object System.Collections.Generic.List[object]
            foreach ($x in $val) { $items.Add($x) }
            if ($items.Count -eq 0) {
                $lines.Add("${key}: []")
            }
            else {
                $lines.Add("${key}:")
                foreach ($item in $items) {
                    $lines.Add("  - " + (Format-YamlScalar -Value $item))
                }
            }
        }
        else {
            $lines.Add("${key}: " + (Format-YamlScalar -Value $val))
        }
    }

    $lines.Add('---')
    $header = ($lines -join "`n")
    if ([string]::IsNullOrWhiteSpace($Body)) {
        return ($header + "`n") -replace "`r`n", "`n"
    }
    $cleanBody = ($Body -replace "`r`n", "`n").TrimEnd()
    return ($header + "`n" + $cleanBody + "`n")
}

function Merge-MarkedSection {
    param(
        [AllowEmptyString()][string]$ExistingBody = '',
        [Parameter(Mandatory = $true)][string]$StartMarker,
        [Parameter(Mandatory = $true)][string]$EndMarker,
        [Parameter(Mandatory = $true)][string]$SectionContent
    )

    $normalized = ($ExistingBody -replace "`r`n", "`n").TrimEnd()
    $block = "$StartMarker`n$($SectionContent.Trim())`n$EndMarker"
    $pattern = [Regex]::Escape($StartMarker) + '[\s\S]*?' + [Regex]::Escape($EndMarker)

    if ([Regex]::IsMatch($normalized, $pattern)) {
        return ([Regex]::Replace($normalized, $pattern, { param($m) $block })) + "`n"
    }
    if ([string]::IsNullOrWhiteSpace($normalized)) {
        return $block + "`n"
    }
    return $normalized + "`n`n" + $block + "`n"
}

function ConvertTo-HtmlParagraphs {
    param(
        [AllowEmptyString()][string]$MarkdownText = '',
        [string]$Signature = ''
    )

    $clean = ($MarkdownText -replace "`r`n", "`n").Trim()
    $blocks = $clean -split "\n\s*\n"
    $htmlBlocks = New-Object System.Collections.Generic.List[string]

    foreach ($blk in $blocks) {
        $b = $blk.Trim()
        if ($b -eq '') { continue }
        # Strip inline markdown emphasis safely for basic reading view
        $escaped = [System.Net.WebUtility]::HtmlEncode($b)
        $escaped = [System.Text.RegularExpressions.Regex]::Replace($escaped, '\*\*(.+?)\*\*', '<strong>$1</strong>')
        $escaped = [System.Text.RegularExpressions.Regex]::Replace($escaped, '\*(.+?)\*', '<em>$1</em>')
        $escaped = $escaped -replace "`n", "<br>`n"
        if ($b -match '^#{1,3}\s+(.+)$') {
            $headingText = [System.Net.WebUtility]::HtmlEncode($Matches[1].Trim())
            $htmlBlocks.Add("<p class=`"story-chapter-heading`"><strong><em>$headingText</em></strong></p>")
        }
        else {
            $htmlBlocks.Add("<p>$escaped</p>")
        }
    }

    if (-not [string]::IsNullOrWhiteSpace($Signature)) {
        $sigHtml = [System.Net.WebUtility]::HtmlEncode($Signature)
        $htmlBlocks.Add("<p class=`"story-signature`">— $sigHtml</p>")
    }

    return ($htmlBlocks -join "`n")
}

function Get-WordCountAndReadTime {
    param([AllowEmptyString()][string]$Text = '')
    $words = ([Regex]::Matches($Text, '\S+')).Count
    $mins = [Math]::Max(1, [int][Math]::Ceiling($words / 200.0))
    return [pscustomobject]@{
        WordCount = $words
        ReadTime  = "$mins min"
    }
}
