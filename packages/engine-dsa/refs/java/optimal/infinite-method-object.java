import java.util.*;
import java.util.function.Supplier;

class Solution {
    public String solve(String method) {
        Map<String, Supplier<String>> obj = new HashMap<>();
        obj.put(method, () -> method);
        return obj.get(method).get();
    }
}
