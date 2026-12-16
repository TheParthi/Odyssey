import java.util.*;

class Solution {
    private int n;
    private int[] memo;

    private static int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }

    public int solve(int n) {
        this.n = n;
        memo = new int[1 << n];
        Arrays.fill(memo, -1);
        return ways(0, 1);
    }

    private int ways(int mask, int i) {
        if (i > n) return 1;
        if (memo[mask] >= 0) return memo[mask];
        int total = 0;
        for (int v = 1; v <= n; v++)
            if ((mask & (1 << (v - 1))) == 0 && gcd(v, i) == 1) total += ways(mask | (1 << (v - 1)), i + 1);
        return memo[mask] = total;
    }
}
