def solve(roll: int, name: str) -> str:
    memory = [{"roll": roll, "name": name}]
    p = 0
    copy = {"roll": memory[p]["roll"], "name": memory[p]["name"]}
    lines = [copy["name"], str(copy["roll"])]
    return "\n".join(lines)
