import java.util.*;

class Solution {
    public int solve(int n) {
        boolean[] composite = new boolean[Math.max(n + 1, 0)];
        int count = 0;
        for (int i = 2; i <= n; i++) {
            if (composite[i]) continue;
            count++;
            for (long m = (long) i * i; m <= n; m += i) composite[(int) m] = true;
        }
        return count;
    }
}
