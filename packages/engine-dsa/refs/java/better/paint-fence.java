import java.util.*;

class Solution {
    private long[] memo;
    private int k;

    public int solve(int n, int k) {
        this.k = k;
        memo = new long[n + 1];
        Arrays.fill(memo, -1);
        return (int) ways(n);
    }

    private long ways(int i) {
        if (i == 1) return k;
        if (i == 2) return (long) k * k;
        if (memo[i] != -1) return memo[i];
        memo[i] = (long) (k - 1) * (ways(i - 1) + ways(i - 2));
        return memo[i];
    }
}
