# ═══════════════════════════════════════════════════════════
#  포트폴리오 → PDF 한 권 만들기
# ───────────────────────────────────────────────────────────
#  쓰는 방법: 파워셸에서 이 폴더로 간 뒤
#      .\build-pdf.ps1
#
#  하는 일:
#    1. 크롬으로 세 페이지를 각각 PDF로 뽑습니다
#       (메인 / Cook Vision / Smart Crosswalk)
#    2. 하나로 합쳐 PDF를 만듭니다
#       - 기본(문서판)      → 조원근_포트폴리오_문서.pdf  (사이트에서 내려받는 공개 파일)
#       - 사이트 통째 버전 → 조원근_포트폴리오.pdf        (내 컴퓨터 전용, git에 안 올라감)
#
#  PDF 모양이 이상하면 print.css 만 고치고 다시 실행하면 됩니다.
# ═══════════════════════════════════════════════════════════

$ErrorActionPreference = 'Stop'

# 이 스크립트가 있는 폴더를 기준으로 경로를 잡습니다
$root   = $PSScriptRoot
$build  = Join-Path $root '.pdf-build'
$output = Join-Path $root '조원근_포트폴리오_문서.pdf'

# ── 크롬 찾기 ──────────────────────────────────────────────
$chromeCandidates = @(
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)
$chrome = $chromeCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $chrome) {
  Write-Host '크롬을 찾을 수 없습니다. 크롬이 설치되어 있어야 PDF를 만들 수 있습니다.' -ForegroundColor Red
  exit 1
}
Write-Host "크롬 찾음: $chrome"

# ── 중간 파일 폴더 준비 ────────────────────────────────────
if (-not (Test-Path $build)) {
  New-Item -ItemType Directory -Path $build | Out-Null
}

# ── 뽑을 페이지 목록 (이 순서대로 PDF에 들어갑니다) ────────
#
#   기본값은 'portfolio-doc.html' 한 장입니다.
#   이 파일은 지원서 첨부용으로 따로 만든 문서이고,
#   웹사이트(index.html)와는 별개입니다.
#
#   웹사이트 전체를 통째로 PDF로 만들고 싶으면
#   아래 $pages 를 주석 처리하고 $pagesSite 쪽 주석을 푸세요.
$pages = @(
  @{ Name = 'portfolio-doc'; File = 'portfolio-doc.html' }
)

# 웹사이트 전체 버전 (쓰려면 위 $pages 와 바꿔치기 + 아래 $output 줄의 주석도 풀기)
# $output = Join-Path $root '조원근_포트폴리오.pdf'
# $pages = @(
#   @{ Name = '1-main';            File = 'index.html'                    },
#   @{ Name = '2-arm-factory';     File = 'projects\arm-factory.html'     },
#   @{ Name = '3-cook-vision';     File = 'projects\cook-vision.html'     },
#   @{ Name = '4-smart-crosswalk'; File = 'projects\smart-crosswalk.html' }
# )

$parts = @()

# 크롬이 이미 켜져 있으면 기본 프로필이 잠겨서 헤드리스 모드가 조용히 죽습니다.
# 그래서 PDF 만들기 전용 임시 프로필을 따로 씁니다.
$profileDir = Join-Path $env:TEMP 'chrome-pdf-profile'

foreach ($page in $pages) {
  $src = Join-Path $root $page.File
  if (-not (Test-Path $src)) {
    Write-Host "건너뜀 (파일 없음): $($page.File)" -ForegroundColor Yellow
    continue
  }

  $pdf = Join-Path $build "$($page.Name).pdf"
  $url = 'file:///' + ($src -replace '\\', '/')

  Write-Host "PDF 생성 중: $($page.File)"

  # --headless=new                            : 창 없이 실행
  # --user-data-dir                           : 임시 프로필 (켜져 있는 크롬과 충돌 방지)
  # --no-pdf-header-footer                    : 날짜/URL 머리말 제거
  # --virtual-time-budget=20000               : 사진·글꼴 다 불러올 시간 20초 확보
  # --run-all-compositor-stages-before-draw   : 그림이 덜 그려진 채 찍히는 것 방지
  & $chrome --headless=new --disable-gpu --no-sandbox `
            --user-data-dir="$profileDir" `
            --no-pdf-header-footer `
            --virtual-time-budget=20000 `
            --run-all-compositor-stages-before-draw `
            --print-to-pdf="$pdf" `
            $url 2>$null

  # 크롬은 파일을 다 쓰기 전에 제어권을 돌려주기도 합니다.
  # 그래서 파일이 생기고 크기가 더 이상 늘지 않을 때까지 최대 30초 기다립니다.
  $lastSize = -1
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Milliseconds 500
    if (Test-Path $pdf) {
      $size = (Get-Item $pdf).Length
      if ($size -gt 0 -and $size -eq $lastSize) { break }
      $lastSize = $size
    }
  }

  if ((Test-Path $pdf) -and (Get-Item $pdf).Length -gt 0) {
    $kb = [math]::Round((Get-Item $pdf).Length / 1KB)
    Write-Host "  완료 ($kb KB)" -ForegroundColor Green
    $parts += $pdf
  } else {
    Write-Host "  실패: PDF가 만들어지지 않았습니다" -ForegroundColor Red
  }
}

if ($parts.Count -eq 0) {
  Write-Host 'PDF를 하나도 만들지 못했습니다.' -ForegroundColor Red
  exit 1
}

# ── 세 PDF를 하나로 합치기 ────────────────────────────────
Write-Host ''
Write-Host 'PDF 합치는 중...'

$pyScript = Join-Path $root 'merge-pdf.py'

# 결과물이 다른 프로그램(PDF 뷰어 등)에 열려 있으면 덮어쓸 수 없습니다.
# 미리 확인해서 헷갈리는 메시지가 나오지 않게 합니다.
if (Test-Path $output) {
  try {
    $fs = [System.IO.File]::Open($output, 'Open', 'Write')
    $fs.Close()
  } catch {
    Write-Host ''
    Write-Host "'$output' 파일이 다른 프로그램에서 열려 있습니다." -ForegroundColor Red
    Write-Host 'PDF 뷰어를 닫고 다시 실행해 주세요.' -ForegroundColor Red
    exit 1
  }
}

python $pyScript $output $parts

if ($LASTEXITCODE -ne 0) {
  Write-Host '합치기에 실패했습니다.' -ForegroundColor Red
  exit 1
}

$kb = [math]::Round((Get-Item $output).Length / 1KB)
Write-Host ''
Write-Host "완성: $output ($kb KB)" -ForegroundColor Green
