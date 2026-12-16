import java.util.*;

class Solution {
    public Result solve(Employee employee, NewAddress newAddress) {
        Result updated = new Result();
        updated.id = employee.id;
        updated.name = employee.name;
        updated.address = new Address2();
        updated.address.city = newAddress.city;
        updated.address.pinCode = newAddress.pinCode;
        return updated;
    }
}
