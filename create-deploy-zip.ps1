# Creates deploy.zip for Hostinger "Upload your website files"
$root = $PSScriptRoot
$zipPath = Join-Path $root "deploy.zip"

if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

$items = @(
  "server.js",
  "package.json",
  "public",
  "src"
)

Compress-Archive -Path ($items | ForEach-Object { Join-Path $root $_ }) -DestinationPath $zipPath -Force

Write-Host "Created: $zipPath"
Write-Host "Upload this ZIP in Hostinger hPanel -> Add Website -> Node.js Apps -> Upload"
Write-Host "Do NOT include .env in the zip - set env vars in hPanel instead."