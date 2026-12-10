# PDF 여러 개를 하나로 합치는 보조 스크립트입니다.
# build-pdf.ps1 이 자동으로 불러서 씁니다. 직접 실행할 필요는 없습니다.
#
#   사용법: python merge-pdf.py 결과물.pdf 조각1.pdf 조각2.pdf ...

import sys

try:
    from pypdf import PdfWriter
except ImportError:
    print("pypdf가 설치되어 있지 않습니다. 먼저 아래 명령을 실행해 주세요:")
    print("    pip install pypdf")
    sys.exit(1)

if len(sys.argv) < 3:
    print("사용법: python merge-pdf.py 결과물.pdf 조각1.pdf [조각2.pdf ...]")
    sys.exit(1)

output = sys.argv[1]
parts = sys.argv[2:]

writer = PdfWriter()
total = 0

for part in parts:
    writer.append(part)
    print(f"  합침: {part}")

with open(output, "wb") as f:
    writer.write(f)

total = len(writer.pages)
print(f"\n총 {total}쪽")
