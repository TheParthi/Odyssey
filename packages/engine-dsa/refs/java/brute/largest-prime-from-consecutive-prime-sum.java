import java.util.*;

class Solution {
    private boolean isPrime(int m) {
        if (m < 2) return false;
        for (int d = 2; (long) d * d <= m; d++) {
            if (m % d == 0) return false;
        }
        return true;
    }

    public int solve(int n) {
        for (int m = n; m >= 2; m--) {
            if (!isPrime(m)) continue;
            long sum = 0;
            for (int p = 2; sum < m; p++) {
                if (isPrime(p)) sum += p;
            }
            if (sum == m) return m;
        }
        return 0;
    }
}
