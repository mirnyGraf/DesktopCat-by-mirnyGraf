[CmdletBinding()]
param(
    [string]$PythonExecutable = 'python'
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$build = Join-Path $root 'build/windows'
$dist = Join-Path $root 'dist/windows'

Push-Location $root
try {
    & $PythonExecutable -c "import platform, struct, sys; assert sys.platform == 'win32' and struct.calcsize('P') == 8 and platform.machine().upper() in ('AMD64', 'X86_64'), 'A Windows x64 Python interpreter is required'; import PyInstaller"
    if ($LASTEXITCODE -ne 0) { throw 'Use an activated Windows x64 Python environment with requirements-build-windows.txt installed.' }

    New-Item -ItemType Directory -Force -Path $build, $dist | Out-Null
    & $PythonExecutable -m PyInstaller --clean --noconfirm --distpath $dist --workpath $build (Join-Path $root 'packaging/DesktopCat.spec')
    if ($LASTEXITCODE -ne 0) { throw "PyInstaller failed: $LASTEXITCODE" }

    $app = Join-Path $dist 'DesktopCat'
    $exe = Join-Path $app 'DesktopCat.exe'
    if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw "Missing built executable: $exe" }
    $zip = Join-Path $dist 'DesktopCat-Windows-x64.zip'
    Compress-Archive -Path $app -DestinationPath $zip -CompressionLevel Optimal -Force
    if (-not (Test-Path -LiteralPath $zip -PathType Leaf)) { throw "Missing ZIP: $zip" }
    $sha = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
    "$sha  DesktopCat-Windows-x64.zip" | Set-Content -LiteralPath "$zip.sha256" -Encoding ASCII

    Write-Host "Built: $zip"
    Write-Host "SHA256: $sha"
    Write-Host "Before distribution, run scripts/test-windows-package.ps1 against the ZIP."
}
finally {
    Pop-Location
}
