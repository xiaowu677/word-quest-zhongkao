param(
  [string]$Voice = "en-US-AriaNeural",
  [string]$Rate = "-5%",
  [switch]$Force
)

$ErrorActionPreference = "Stop"
$arguments = @(
  (Join-Path $PSScriptRoot "generate_audio.py"),
  "--voice", $Voice,
  "--rate", $Rate
)
if ($Force) {
  $arguments += "--force"
}

& python @arguments
if ($LASTEXITCODE -ne 0) {
  throw "Audio generation failed."
}
