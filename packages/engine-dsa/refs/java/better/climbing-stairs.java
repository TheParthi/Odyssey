import java.util.*;

class Solution {
    private int[] memo;

    private int ways(int k) {
        if (k <= 1) return 1;
        if (memo[k] != 0) return memo[k];
        return memo[k] = ways(k - 1) + ways(k - 2);
    }

    public int solve(int n) {
        memo = new int[n + 1];
        return ways(n);
    }
}
