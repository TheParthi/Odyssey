import java.util.*;

class Solution {
    private long[][] memo;

    private long paths(int r, int c) {
        if (r == 0 || c == 0) return 1;
        if (memo[r][c] > 0) return memo[r][c];
        memo[r][c] = paths(r - 1, c) + paths(r, c - 1);
        return memo[r][c];
    }

    public int solve(int m, int n) {
        memo = new long[m][n];
        return (int) paths(m - 1, n - 1);
    }
}
