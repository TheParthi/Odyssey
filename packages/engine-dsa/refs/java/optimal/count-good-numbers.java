import java.util.*;

class Solution {
    private static final long MOD = 1_000_000_007L;

    private long power(long base, long exp) {
        if (exp == 0) return 1;
        long half = power(base, exp / 2);
        long sq = half * half % MOD;
        return exp % 2 == 1 ? sq * base % MOD : sq;
    }

    public int solve(int n) {
        long evens = (n + 1L) / 2, odds = n / 2;
        return (int) (power(5, evens) * power(4, odds) % MOD);
    }
}
