import java.util.*;

class Solution {
    static final long MOD = 1000000007L;
    long[] memo;
    long ways(int m) {
        if (m == 0) return 1;
        if (memo[m] != -1) return memo[m];
        long total = 0;
        for (int a = 0; a < m; a += 2) total = (total + ways(a) * ways(m - 2 - a)) % MOD;
        return memo[m] = total;
    }
    public int solve(int numPeople) { memo = new long[numPeople + 1]; Arrays.fill(memo, -1); return (int) ways(numPeople); }
}
