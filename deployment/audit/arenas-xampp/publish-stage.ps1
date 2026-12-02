param([Parameter(Mandatory=$true)][ValidatePattern('^[a-z0-9-]+$')][string]$Stage)
$ErrorActionPreference='Stop'
$arenaRoot=(Resolve-Path '.').Path
$meta=Get-Content deployment/run/msfd-backend.json -Raw | ConvertFrom-Json
$recordedRoot=[IO.Path]::GetFullPath([string]$meta.project)
if(-not $recordedRoot.Equals($arenaRoot,[StringComparison]::OrdinalIgnoreCase)){throw 'Projeto do serviço diferente'}
$serverProcess=Get-CimInstance Win32_Process -Filter "ProcessId = $($meta.pid)"
if(-not $serverProcess -or $serverProcess.CommandLine -notmatch 'scripts[\\/]start-lan\.mjs' -or [IO.Path]::GetFileName($serverProcess.ExecutablePath) -ne 'node.exe'){throw 'Serviço não corresponde ao projeto'}
foreach($relative in @('deployment/msfd-work/staging','deployment/msfd-work/previous','dist','server-dist')){
 $target=[IO.Path]::GetFullPath((Join-Path $arenaRoot $relative))
 if(-not $target.StartsWith($arenaRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Destino fora do projeto'}
}
Stop-Process -Id ([int]$meta.pid) -ErrorAction Stop
$buildResult=1
try {
 $ErrorActionPreference='Continue'
 npm.cmd run build:lan *> "deployment/audit/arenas-xampp/$Stage-build.log"
 $buildResult=$LASTEXITCODE
 $ErrorActionPreference='Stop'
} finally {
 Start-Process -FilePath $serverProcess.ExecutablePath -ArgumentList @('scripts/start-lan.mjs') -WorkingDirectory $arenaRoot -WindowStyle Hidden -RedirectStandardOutput "$arenaRoot/deployment/run/arena-backend.log" -RedirectStandardError "$arenaRoot/deployment/run/arena-backend-error.log" -PassThru
}
if($buildResult -ne 0){throw 'A geração da versão falhou; veja o registro'}
Get-Content "deployment/audit/arenas-xampp/$Stage-build.log" -Tail 6
