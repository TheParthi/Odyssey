from typing import Any, List, Optional

import re


def solve(file: str) -> str:
    def read_line(k):
        return file.split('\n')[k]

    count = len(file.split('\n'))
    records = skipped = total = 0
    for k in range(count):
        line = read_line(k).strip()
        if line == '' or line.startswith('#'):
            continue
        parts = line.split(',')
        name = parts[0].strip()
        score = parts[1].strip() if len(parts) == 2 else ''
        if name == '' or not re.fullmatch(r'[0-9]+', score) or int(score) > 100:
            skipped += 1
            continue
        records += 1
        total += int(score)
    return f'records {records}, skipped {skipped}, total {total}'
