$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$name = '@@NAME@@'
$repository = '@@REPOSITORY@@'
$project = '@@PROJECT@@'
$binary = '@@BINARY@@'
$next = '@@NEXT@@'
$installDir = if ($env:@@INSTALL_DIR_VARIABLE@@) { $env:@@INSTALL_DIR_VARIABLE@@ } else { Join-Path $env:LOCALAPPDATA "Programs\$name" }

$arch = switch ($env:PROCESSOR_ARCHITECTURE) {
    'AMD64' { 'amd64' }
    'ARM64' { 'arm64' }
    default { throw "${name}: no $name for $env:PROCESSOR_ARCHITECTURE; see https://github.com/$repository" }
}

$latest = (Invoke-WebRequest -Uri "https://github.com/$repository/releases/latest" -Method Head -UseBasicParsing).BaseResponse
$latestUri = if ($latest.ResponseUri) { $latest.ResponseUri } else { $latest.RequestMessage.RequestUri }
$tag = $latestUri.Segments[-1]
$version = $tag.TrimStart('v')
$archive = "${project}_${version}_windows_$arch.zip"
$download = "https://github.com/$repository/releases/download/$tag"

$work = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid())
New-Item -ItemType Directory -Path $work | Out-Null
try {
    Write-Output "Downloading $name $version for windows/$arch"
    Invoke-WebRequest -Uri "$download/$archive" -OutFile (Join-Path $work $archive) -UseBasicParsing
    Invoke-WebRequest -Uri "$download/checksums.txt" -OutFile (Join-Path $work 'checksums.txt') -UseBasicParsing

    $expected = Get-Content (Join-Path $work 'checksums.txt') |
        Where-Object { ($_ -split '\s+')[1] -eq $archive } |
        ForEach-Object { ($_ -split '\s+')[0] }
    $actual = (Get-FileHash -Algorithm SHA256 (Join-Path $work $archive)).Hash.ToLower()
    if (-not $expected -or $expected -ne $actual) { throw "${name}: the download does not match its checksum" }

    Expand-Archive -Path (Join-Path $work $archive) -DestinationPath (Join-Path $work 'unpacked')
    New-Item -ItemType Directory -Force -Path $installDir | Out-Null
    Copy-Item -Force (Join-Path $work "unpacked\$binary.exe") (Join-Path $installDir "$binary.exe")
} finally {
    Remove-Item -Recurse -Force $work
}
Write-Output "Installed $name $version to $installDir\$binary.exe"

$environment = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment', $true)
$userPath = $environment.GetValue('Path', '', [Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
if (($userPath -split ';') -notcontains $installDir) {
    $environment.SetValue('Path', ((@($userPath, $installDir) | Where-Object { $_ }) -join ';'), [Microsoft.Win32.RegistryValueKind]::ExpandString)
    Add-Type -Namespace CloudWalk -Name Environment -MemberDefinition @'
[DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Auto)]
public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, UIntPtr wParam, string lParam, uint fuFlags, uint uTimeout, out UIntPtr lpdwResult);
'@
    $result = [UIntPtr]::Zero
    [CloudWalk.Environment]::SendMessageTimeout([IntPtr]0xffff, 0x1A, [UIntPtr]::Zero, 'Environment', 2, 5000, [ref]$result) | Out-Null
    $env:Path = "$env:Path;$installDir"
    Write-Output "Added $installDir to your PATH. Open a new terminal, then: $next"
} else {
    Write-Output "Next: $next"
}
$environment.Close()
