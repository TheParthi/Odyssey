Result solve(Employee& employee, NewAddress& newAddress) {
    Result updated;
    updated.id = employee.id;
    updated.name = employee.name;
    updated.address = Address2{};
    updated.address.city = newAddress.city;
    updated.address.pinCode = newAddress.pinCode;
    return updated;
}
