import re


def solve(file: str) -> str:
    records = skipped = total = 0
    for raw in file.split('\n'):
        line = raw.strip()
        if line == '' or line.startswith('#'):
            continue
        parts = line.split(',')
        if len(parts) != 2:
            skipped += 1
            continue
        name, score = parts[0].strip(), parts[1].strip()
        if name == '' or not re.fullmatch(r'[0-9]+', score) or int(score) > 100:
            skipped += 1
            continue
        records += 1
        total += int(score)
    return f'records {records}, skipped {skipped}, total {total}'
