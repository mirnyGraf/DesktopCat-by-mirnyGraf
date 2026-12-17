[CmdletBinding()]
param(
    [string]$ZipPath = (Join-Path $PSScriptRoot '../dist/windows/DesktopCat-Windows-x64.zip')
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$zip = (Resolve-Path -LiteralPath $ZipPath).Path
if (Test-Path -LiteralPath "$zip.sha256" -PathType Leaf) {
    $expected = ((Get-Content -LiteralPath "$zip.sha256" -Raw).Trim() -split '\s+')[0]
    $actual = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
    if ($actual -ne $expected) { throw 'ZIP checksum mismatch.' }
}
$workspace = Join-Path ([System.IO.Path]::GetTempPath()) ("DesktopCat-smoke-" + [Guid]::NewGuid().ToString('N'))
$extracted = Join-Path $workspace 'extract'
$working = Join-Path $workspace 'empty-working-directory'
$oldPlatform = $env:QT_QPA_PLATFORM
New-Item -ItemType Directory -Path $workspace, $working | Out-Null
try {
    Expand-Archive -LiteralPath $zip -DestinationPath $extracted
    $app = Join-Path $extracted 'DesktopCat'
    $exe = Join-Path $app 'DesktopCat.exe'
    $runtime = Join-Path $app '_internal'
    foreach ($asset in @('web/pet.html', 'web/stage.js', 'Scene.qml', 'clips/black/idle.png', 'purr.wav')) {
        if (-not (Test-Path -LiteralPath (Join-Path $runtime $asset) -PathType Leaf)) {
            throw "Bundled asset missing: $asset"
        }
    }
    if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw "Bundled EXE missing: $exe" }
    # Compare every original runtime asset to the packaged copy, byte for
    # byte; this detects corrupted, omitted or accidentally replaced visuals.
    $sourceRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
    $assets = @(
        Get-ChildItem -LiteralPath (Join-Path $sourceRoot 'web'), (Join-Path $sourceRoot 'clips') -File -Recurse
        Get-Item -LiteralPath (Join-Path $sourceRoot 'purr.wav'), (Join-Path $sourceRoot 'Scene.qml')
    )
    foreach ($asset in $assets) {
        $relative = $asset.FullName.Substring($sourceRoot.Length + 1)
        $packaged = Join-Path $runtime $relative
        if (-not (Test-Path -LiteralPath $packaged -PathType Leaf)) {
            throw "Bundled original asset missing: $relative"
        }
        if ((Get-FileHash -LiteralPath $asset.FullName -Algorithm SHA256).Hash -ne
            (Get-FileHash -LiteralPath $packaged -Algorithm SHA256).Hash) {
            throw "Bundled original asset hash differs: $relative"
        }
    }
    $helper = Get-ChildItem -LiteralPath $runtime -Filter 'QtWebEngineProcess.exe' -File -Recurse | Select-Object -First 1
    if (-not $helper) { throw 'QtWebEngineProcess.exe is missing from the package.' }

    # Run from outside the bundle and source checkout, forcing the native Qt
    # Windows platform. Ensure a missing/truncated Qt runtime cannot be hidden
    # by an automatic renderer fallback in this test.
    $env:QT_QPA_PLATFORM = 'windows'
    foreach ($renderer in @('web', 'raster', 'quick')) {
        Write-Host "Smoke-testing extracted Windows EXE: $renderer"
        $process = Start-Process -FilePath $exe -WorkingDirectory $working -ArgumentList @('--smoke-test', '--renderer', $renderer) -PassThru
        try {
            if (-not $process.WaitForExit(60000)) {
                & taskkill.exe /PID $process.Id /T /F | Out-Host
                throw "Smoke test timed out: $renderer"
            }
            if ($process.ExitCode -ne 0) {
                throw "Smoke test failed ($renderer): exit $($process.ExitCode)"
            }
        }
        finally {
            $process.Dispose()
        }
    }
    Write-Host "PASS: extracted DesktopCat.exe, native Windows platform, web/raster/quick renderers."
}
finally {
    $env:QT_QPA_PLATFORM = $oldPlatform
    Remove-Item -LiteralPath $workspace -Recurse -Force
}
