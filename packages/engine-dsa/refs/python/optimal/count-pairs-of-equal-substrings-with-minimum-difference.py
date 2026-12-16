def solve(first: str, second: str) -> int:
    first_at = {}
    for i in range(len(first) - 1, -1, -1):
        first_at[first[i]] = i
    last_at = {}
    for x, ch in enumerate(second):
        last_at[ch] = x
    best = float('inf')
    count = 0
    for ch, i in first_at.items():
        if ch not in last_at:
            continue
        diff = i - last_at[ch]
        if diff < best:
            best = diff
            count = 1
        elif diff == best:
            count += 1
    return count
