$ErrorActionPreference = 'Stop'

$mobileDir = Split-Path $PSScriptRoot -Parent
$rootDir = Split-Path $mobileDir -Parent
$jdkRoot = "$env:LOCALAPPDATA\Android\jdk-17"
$sdkRoot = "$env:LOCALAPPDATA\Android\Sdk"

if (-not (Test-Path "$jdkRoot\bin\java.exe")) {
  throw "JDK 17 not found at $jdkRoot"
}
if (-not (Test-Path "$sdkRoot\platforms\android-35")) {
  throw "Android 35 SDK not found at $sdkRoot"
}

$env:JAVA_HOME = $jdkRoot
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$env:Path = "$jdkRoot\bin;$sdkRoot\build-tools\35.0.0;$sdkRoot\platform-tools;$env:Path"

Write-Host "1/4 Preparing latest sharded catalog data & building mobile bundle..."
Set-Location $mobileDir
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "2/4 Syncing web bundle into Android project..."
npx cap sync android
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "3/4 Compiling & signing Android Release APK..."
Set-Location (Join-Path $mobileDir "android")
& .\gradlew.bat assembleRelease --no-daemon
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$builtApk = Join-Path $mobileDir "android\app\build\outputs\apk\release\app-release.apk"
if (-not (Test-Path $builtApk)) {
  throw "Release APK was not generated at $builtApk"
}

$releaseDir = Join-Path $mobileDir "release"
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null
$outApk1 = Join-Path $releaseDir "NiniAnimeNox-v1.0.0-release.apk"
$outApk2 = Join-Path $rootDir "NiniAnimeNox-v1.0.0-release.apk"
$outApk3 = Join-Path $rootDir "NiniAnimeNox.apk"
Copy-Item -Force $builtApk $outApk1
Copy-Item -Force $builtApk $outApk2
Copy-Item -Force $builtApk $outApk3

Write-Host "4/4 Verifying APK signature & manifest metadata..."
& "$sdkRoot\build-tools\35.0.0\apksigner.bat" verify --verbose $outApk2
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

& "$sdkRoot\build-tools\35.0.0\aapt2.exe" dump badging $outApk2 | Select-String "package:|sdkVersion:|targetSdkVersion:|application-label:|launchable-activity:"

$sizeMb = [math]::Round((Get-Item $outApk2).Length / 1MB, 2)
Write-Host ""
Write-Host "SUCCESS! Installable Release APK ready ($sizeMb MB):"
Write-Host "  $outApk2"
