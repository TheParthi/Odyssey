Result solve(Employee& employee, NewAddress& newAddress) {
    employee.address.city = newAddress.city;
    employee.address.pinCode = newAddress.pinCode;
    Result r; r.id = employee.id; r.name = employee.name;
    r.address.city = employee.address.city; r.address.pinCode = employee.address.pinCode;
    return r;
}
