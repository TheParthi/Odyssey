from typing import Any, List, Optional

def solve(employee: Employee, newAddress: NewAddress) -> Result:
    updated = Result()
    updated.id = employee.id
    updated.name = employee.name
    updated.address = Address2()
    updated.address.city = newAddress.city
    updated.address.pinCode = newAddress.pinCode
    return updated
