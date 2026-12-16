def solve(word: str) -> int:
    weight = '11222333444555666777888999'
    count = 0
    for avg in range(1, 10):
        seen = {0: 1}
        total = 0
        for ch in word:
            total += int(weight[ord(ch) - 97]) - avg
            c = seen.get(total, 0)
            count += c
            seen[total] = c + 1
    return count
