from typing import Any, List, Optional

def solve(employee: Employee, newAddress: NewAddress) -> Result:
    employee.address.city = newAddress.city
    employee.address.pinCode = newAddress.pinCode
    return Result(employee.id, employee.name, Address2(employee.address.city, employee.address.pinCode))
