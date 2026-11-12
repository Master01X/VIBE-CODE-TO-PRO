$arch = Get-Content -Raw -Encoding UTF8 ref_c4_06_lesson.md
$stack = Get-Content -Raw -Encoding UTF8 ref_c4_07_stack_lesson.md
# remove arch tomorrow line
$arch = $arch -replace '(?m)^\*\*Tomorrow:\*\* Choosing a stack.*\r?\n?$',''
# remove stack top title and study time header block (first 3 lines-ish) and its tomorrow line, we'll integrate
$stackBody = $stack -replace '(?ms)^# Week 4.*?\r?\n\r?\n','' 
$stackBody = $stackBody -replace '(?m)^\*\*Tomorrow:\*\* Wireframing.*\r?\n?$',''

$combined = @"
# Week 4 · Day 6: Architecture + Stack Choice — Plan the System and Pick Provisional Tools

**Study time:** ~3 hrs  |  **Part 1 (Architecture one-pager):** ~1.5 hrs  |  **Part 2 (Choosing a stack):** ~1.5 hrs

This combined lesson covers two connected planning steps in one day: first, describe how your system fits together at a high level (architecture one-pager), then choose provisional technologies for those parts based on needs and constraints (stack choice).

---

## Part 1: The Architecture One-Pager

"@ + "`r`n" + ($arch -replace '(?m)^# Week 4.*\r?\n','' -replace '(?m)^\*\*Study time:.*\r?\n\r?\n','') + "`r`n`r`n---`r`n`r`n## Part 2: Choosing a Stack`r`n`r`n" + $stackBody + "`r`n`r`n**Tomorrow:** Wireframing — sketching screens, layout, and user flows so you can plan what to build before choosing visual details or writing code.`r`n"

Set-Content -Encoding UTF8 combined_c4_06.md $combined
"wrote"
