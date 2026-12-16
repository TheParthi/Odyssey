def solve(s: str) -> str:
    best = '-1'
    best_score = 0
    for word in s.split(' '):
        seen = {}
        score = 0
        for ch in word:
            seen[ch] = seen.get(ch, 0) + 1
            if seen[ch] == 2:
                score += 1
        if score > best_score:
            best_score = score
            best = word
    return best
