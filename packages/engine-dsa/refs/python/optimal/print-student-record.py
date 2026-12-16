def solve(roll: int, name: str) -> str:
    memory = [{"roll": roll, "name": name}]
    p = 0

    def print_student(ptr: int) -> str:
        return memory[ptr]["name"] + "\n" + str(memory[ptr]["roll"])

    return print_student(p)
