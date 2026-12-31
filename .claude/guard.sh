#!/bin/sh
# Claude Code 的防護：聊天紀錄送進 AI 之前先擋下。結束碼 2 代表阻擋。
# 這是防止意外的安全網，不能防止刻意繞過。
LC_ALL=C; export LC_ALL
stop() { printf '%s\n' "$1" >&2; exit 2; }
# 去掉每次都會附上的路徑，否則專案放在「下載」資料夾時，所有動作都會被擋
input=$(sed -E 's/"(cwd|transcript_path)" *: *"[^"]*"//g' | awk '{ p = ENVIRON["CLAUDE_PROJECT_DIR"]; if (p != "") while (i = index($0, p)) $0 = substr($0, 1, i - 1) substr($0, i + length(p)); print }')
has() { printf '%s' "$input" | grep -qE -e "$1"; }
tab=$(printf '\t')
day='[0-9]{4}[/.][0-9]{1,2}[/.][0-9]{1,2} ?(（(...)?...）|\((...)?...\)|(星期|週)...)'
chat="^(...)?\[LINE\] |^[^0-9]{0,8}$day|^[^0-9]{0,8}[0-9]{1,2}:[0-9]{2}$tab|id=\"recap-data\">\{"

if [ "$1" = prompt ]; then
  msg='已擋下這則訊息，內容沒有送給 AI。它看起來含有聊天紀錄。請用瀏覽器打開 index.html，在網頁裡選擇檔案。'
  has '\[LINE\] ' && stop "$msg"
  has '@(\\"[^"]*|[^ ]*)\.[tT][xX][tT]' && stop "$msg"
  # 每行開頭的「時間 名稱」就是貼上的聊天紀錄；有日期列時，一行就算
  n=$(printf '%s' "$input" | grep -oE '(\\n|"|午 ?)[[> ]*[0-9]{1,2}:[0-9]{2}]?(\\t| )' | wc -l)
  [ "$n" -ge 2 ] && stop "$msg"
  [ "$n" -ge 1 ] && has "$day" && stop "$msg"
  exit 0
fi

msg='已擋下：這個動作可能讀到聊天紀錄或回顧成品。請改用虛構範例，並請使用者自己在瀏覽器操作。'
has '\.[tT][xX][tT]|\[LINE\]|我們的年度聊天回顧-' && stop "$msg"
# 「下載」在這個專案是常用詞，所以中文資料夾名稱要在路徑裡才算
has '(Downloads|Desktop)([^A-Za-z0-9_-]|$)|(下載|桌面)[/\\]|[/\\](下載|桌面)([" ]|$)' && stop "$msg"
# 檔名看不出來時，檢查內容：先看指定的檔案，再看整個專案資料夾
file=$(printf '%s' "$input" | sed -nE 's/.*"(file_path|path|notebook_path)" *: *"([^"]*)".*/\2/p')
[ -n "$file" ] && [ -f "${CLAUDE_PROJECT_DIR:-.}$file" ] && file="${CLAUDE_PROJECT_DIR:-.}$file"
[ -n "$file" ] && [ -f "$file" ] && grep -qaE -e "$chat" "$file" && stop "$msg"
found=$(grep -rlaE --exclude-dir=.git -e "$chat" "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null)
[ -n "$found" ] && stop "已擋下：專案資料夾裡有聊天紀錄或回顧成品。請使用者先把這些檔案移到資料夾外，再繼續：
$found"
exit 0
