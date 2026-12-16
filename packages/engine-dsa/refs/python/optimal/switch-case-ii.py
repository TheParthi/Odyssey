def solve(status: str) -> str:
    messages = {'OK': 'Success', 'ERROR': 'Failure', 'PENDING': 'Waiting'}
    if status in messages:
        return messages[status]
    return 'Unknown'
