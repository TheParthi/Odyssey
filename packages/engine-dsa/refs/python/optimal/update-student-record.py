def solve(rollNumber: int, name: str) -> Result:
    def create_student(r: int, n: str) -> Result:
        record = Result()
        record.roll = r
        record.name = n
        return record

    return create_student(rollNumber, name)
