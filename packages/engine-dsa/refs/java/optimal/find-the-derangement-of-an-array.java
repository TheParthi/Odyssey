import java.util.*;

class Solution {
    public int solve(int n) {
        final long MOD = 1000000007L;
        long prev2 = 1, prev1 = 0;
        for (int m = 2; m <= n; m++) {
            long cur = (m - 1) * ((prev1 + prev2) % MOD) % MOD;
            prev2 = prev1;
            prev1 = cur;
        }
        return (int) prev1;
    }
}
