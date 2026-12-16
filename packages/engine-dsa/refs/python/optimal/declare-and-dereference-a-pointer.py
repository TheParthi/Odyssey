def solve(a: int) -> int:
    memory = [0, 0]
    addr_a = len(memory)
    memory.append(a)
    p = None
    p = addr_a
    return memory[p]
