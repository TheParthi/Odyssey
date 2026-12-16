import java.util.*;

class Solution {
    static final long MOD = 1000000007L;
    int n, k; long evens, odds; long[] memo;
    long ways(int i, int lastEven, int left) {
        if (left < 0) return 0;
        if (i == n) return left == 0 ? 1 : 0;
        int key = (i * 2 + lastEven) * (k + 1) + left;
        if (memo[key] != -1) return memo[key];
        long viaOdd = odds * ways(i + 1, 0, left) % MOD;
        long viaEven = evens * ways(i + 1, 1, left - lastEven) % MOD;
        return memo[key] = (viaOdd + viaEven) % MOD;
    }
    public int solve(int n, int m, int k) {
        this.n = n; this.k = k; evens = m / 2; odds = m - evens;
        memo = new long[(n + 1) * 2 * (k + 1)]; Arrays.fill(memo, -1);
        return (int) ways(0, 0, k);
    }
}
