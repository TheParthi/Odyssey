def solve(k: int) -> str:
    items = ['4', '7']
    head = 0
    while len(items) < k:
        items.append(items[head] + '4')
        items.append(items[head] + '7')
        head += 1
    return items[k - 1]
