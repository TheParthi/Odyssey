import java.util.*;

class Solution {
    public String solve(int N) {
        long x = Math.abs((long) N);
        StringBuilder bits = new StringBuilder();
        while (x > 0) { bits.insert(0, x % 2); x /= 2; }
        return bits.toString().endsWith("1") ? "Odd" : "Even";
    }
}
