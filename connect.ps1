param([switch]$VerifyOnly)

$ErrorActionPreference = 'Stop'
$helper = Join-Path $PSScriptRoot 'wps-agent.mjs'
$key = [Environment]::GetEnvironmentVariable('AGENT_API_KEY', 'User')
$secure = $null
$pointer = [IntPtr]::Zero

try {
    if (-not $key) {
        if ($VerifyOnly) { throw 'No AGENT_API_KEY is configured for this Windows user.' }
        $secure = Read-Host 'Paste the WPS Agent key locally (input is hidden)' -AsSecureString
        $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
        $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    }
    if (-not $key.StartsWith('apik:')) { throw 'The key must begin with apik:.' }

    $env:AGENT_API_KEY = $key
    & node $helper auth-check
    if ($LASTEXITCODE -ne 0) { throw 'WPS Agent token verification failed; the key was not saved.' }

    if (-not $VerifyOnly) {
        [Environment]::SetEnvironmentVariable('AGENT_API_KEY', $key, 'User')
        Write-Host 'WPS Agent key saved in the current Windows user environment.'
        Write-Host 'Restart Codex to make it available to new sessions.'
    }
} finally {
    Remove-Item Env:AGENT_API_KEY -ErrorAction SilentlyContinue
    if ($pointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    }
    $key = $null
    $secure = $null
}
