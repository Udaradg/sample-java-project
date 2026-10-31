<#
.SYNOPSIS
  Install Harness2 CLI (github.com/3ae3ae/harness2-cli) on Windows, with this repo's
  Windows-support patch.

.DESCRIPTION
  Upstream harness2-cli supports Linux/macOS only. This script:
    1. clones upstream at a pinned commit (LF line endings, long paths on, benchmark plugin skipped)
    2. applies harness2-cli-windows.patch (file locks, path separators, byte-exact patches,
       UTF-8 mode, process-tree kill on timeout, safe process checks, `harness2 stop`)
    3. installs the `harness2` command with uv on Python 3.13
    4. points harness2 at Claude Code's real claude.exe (not the npm claude.cmd wrapper,
       which cmd.exe would truncate multi-line arguments through)
    5. runs `harness2 demo` (no model calls) as a smoke test

  Safe to re-run: it rebuilds the source folder and reinstalls.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools\harness2\install-windows.ps1
#>
[CmdletBinding()]
param(
    [string]$Commit = '0c811344a4edfe34960b2fc8f286369d7e81fb27',
    [string]$SourceDir = (Join-Path $env:LOCALAPPDATA 'harness2-cli\src')
)

$ErrorActionPreference = 'Continue'   # native tools write progress to stderr; exit codes are checked instead
$patch = Join-Path $PSScriptRoot 'harness2-cli-windows.patch'

function Step($text) { Write-Host "`n==> $text" -ForegroundColor Cyan }
function Check($what) {
    if ($LASTEXITCODE -ne 0) { throw "$what failed (exit code $LASTEXITCODE)" }
}
function Need($name, $hint) {
    if (-not (Get-Command $name -ErrorAction SilentlyContinue)) { throw "'$name' not found on PATH. $hint" }
}

Step 'Checking prerequisites'
Need git    'Install Git for Windows: https://git-scm.com/download/win'
Need uv     'Install uv: powershell -c "irm https://astral.sh/uv/install.ps1 | iex"'
Need claude 'Install Claude Code, then run: claude auth login'
if (-not (Test-Path $patch)) { throw "Patch not found: $patch" }

Step "Cloning harness2-cli at $($Commit.Substring(0, 7)) into $SourceDir"
if (Test-Path $SourceDir) { Remove-Item -Recurse -Force $SourceDir }
New-Item -ItemType Directory -Force (Split-Path $SourceDir) | Out-Null
git clone -q --no-checkout -c core.autocrlf=false -c core.longpaths=true `
    https://github.com/3ae3ae/harness2-cli.git $SourceDir; Check 'git clone'
# The benchmarks plugin is not needed and has paths longer than Windows allows.
git -C $SourceDir sparse-checkout set --no-cone '/*' '!/plugins/'; Check 'git sparse-checkout'
git -C $SourceDir checkout -q $Commit; Check 'git checkout'

Step 'Applying the Windows-support patch'
git -C $SourceDir apply --whitespace=nowarn $patch; Check 'git apply (patch)'

Step 'Installing the harness2 command (uv, Python 3.13)'
uv tool install --quiet --python 3.13 --force --reinstall $SourceDir; Check 'uv tool install'
$toolBin = (& uv tool dir --bin).Trim()
$harness2 = Join-Path $toolBin 'harness2.exe'
if (-not (Test-Path $harness2)) { throw "harness2.exe not found in $toolBin" }
if (-not (($env:PATH -split ';') -contains $toolBin)) {
    uv tool update-shell --quiet; Check 'uv tool update-shell'
    $env:PATH = "$toolBin;$env:PATH"
    Write-Host "Added $toolBin to your user PATH (open a new terminal to pick it up)."
}

Step 'Pointing harness2 at claude.exe'
$claude = (Get-Command claude).Source
if ($claude -notlike '*.exe') {
    # npm install: claude.cmd -> node_modules\@anthropic-ai\claude-code\bin\claude.exe
    $candidate = Join-Path (Split-Path $claude) 'node_modules\@anthropic-ai\claude-code\bin\claude.exe'
    if (Test-Path $candidate) { $claude = $candidate }
    else { Write-Warning "Using $claude. A .cmd wrapper can truncate long prompts; prefer the native claude.exe." }
}
# harness2 splits this setting like a shell command: forward slashes, quoted if it has spaces.
$bin = $claude -replace '\\', '/'
if ($bin -match ' ') { $bin = '"' + $bin + '"' }
& $harness2 config set --global executor.bin $bin; Check 'harness2 config set executor.bin'
& $harness2 config set --global improver.bin $bin; Check 'harness2 config set improver.bin'
Write-Host "executor.bin = improver.bin = $bin"

Step 'Smoke test: harness2 demo (no model calls)'
$demo = Join-Path ([IO.Path]::GetTempPath()) ('harness2-demo-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
& $harness2 demo --output $demo --k 2; Check 'harness2 demo'
Remove-Item -Recurse -Force $demo -ErrorAction SilentlyContinue

Step 'Done'
& $harness2 --version
Write-Host @"

Next, in the project root:
  harness2 doctor          # checks Claude Code, its login and the tasks
  harness2 run --dry-run   # shows the tasks and how many model calls a run makes
See docs/harness2/POC-GUIDE.md.
"@
