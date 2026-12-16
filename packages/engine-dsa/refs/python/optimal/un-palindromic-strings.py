def solve(s: str) -> int:
    n = len(s)
    if n > 26:
        return -1
    used = [False] * 26
    flow = [0] * 26
    total = 0
    for ch in s:
        v = ord(ch) - 97
        best_cost, best_to, best_dir = float('inf'), v, 1
        cost, w = 0, v
        ahead = sum(1 for f in flow if f < 0)
        k = 0
        while k < 26 and cost - ahead < best_cost:
            if not used[w] and cost < best_cost:
                best_cost, best_to, best_dir = cost, w, 1
            cost += 1 if flow[w] >= 0 else -1
            ahead -= 1 if flow[w] < 0 else 0
            w = (w + 1) % 26
            k += 1
        cost, w = 0, v
        ahead = sum(1 for f in flow if f > 0)
        k = 0
        while k < 26 and cost - ahead < best_cost:
            if not used[w] and cost < best_cost:
                best_cost, best_to, best_dir = cost, w, -1
            w = (w + 25) % 26
            cost += 1 if flow[w] <= 0 else -1
            ahead -= 1 if flow[w] > 0 else 0
            k += 1
        x = v
        while x != best_to:
            if best_dir == 1:
                flow[x] += 1
            else:
                flow[(x + 25) % 26] -= 1
            x = (x + best_dir + 26) % 26
        used[best_to] = True
        total += best_cost
    return total
