def solve(status: str) -> str:
    if status == 'OK':
        return 'Success'
    elif status == 'ERROR':
        return 'Failure'
    elif status == 'PENDING':
        return 'Waiting'
    return 'Unknown'
