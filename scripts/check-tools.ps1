$ErrorActionPreference = 'Stop'
$missing = @()
Write-Host "PowerShell $($PSVersionTable.PSVersion)"
foreach ($tool in @('node.exe','npm.cmd','git.exe','docker.exe')) {
    if (Get-Command $tool -ErrorAction SilentlyContinue) {
        & $tool --version
        if ($LASTEXITCODE -ne 0) { $missing += $tool }
    } else { $missing += $tool }
}
if ($missing.Count) { throw "Missing or broken tools: $($missing -join ', ')" }
if ([version]((& node.exe -p 'process.versions.node').Trim()) -lt [version]'22.14.0') {
    throw 'Install Node.js 24 LTS with npm 11.'
}
& docker.exe info --format '{{.ServerVersion}}'
if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop in Linux container mode.' }
Write-Host 'Tool checks complete. Run npm.cmd ci from the project root.'
