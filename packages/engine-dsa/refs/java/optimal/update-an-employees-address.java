import java.util.*;

class Solution {
    public Result solve(Employee employee, NewAddress newAddress) {
        employee.address.city = newAddress.city;
        employee.address.pinCode = newAddress.pinCode;
        return new Result(employee.id, employee.name, new Address2(employee.address.city, employee.address.pinCode));
    }
}
