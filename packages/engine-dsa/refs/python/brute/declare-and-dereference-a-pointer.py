def solve(a: int) -> int:
    names = ["x", "y", "a"]
    memory = [0, 0, a]
    p = None
    for addr in range(len(names)):
        if names[addr] == "a":
            p = addr
    return memory[p]
