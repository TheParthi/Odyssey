import java.util.*;

class Solution {
    public int solve(int n) {
        int total = 0;
        for (int i = 0; i <= n; i++) {
            int a = 0, b = 1;
            for (int j = 0; j < i; j++) {
                int next = a + b;
                a = b;
                b = next;
            }
            total += a;
        }
        return total;
    }
}
