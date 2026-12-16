import java.util.*;

class Solution {
    public int solve(int n) {
        long a = 0, b = 1, total = 0;
        for (int i = 0; i <= n; i++) {
            total += a;
            long next = a + b;
            a = b;
            b = next;
        }
        return (int) total;
    }
}
