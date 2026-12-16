import java.util.*;

class Solution {
    private static final long MOD = 1000000007L;

    public int solve(int n) {
        return (int) d(n);
    }

    private long d(int m) {
        if (m == 1) return 0;
        if (m == 2) return 1;
        return (m - 1) * ((d(m - 1) + d(m - 2)) % MOD) % MOD;
    }
}
