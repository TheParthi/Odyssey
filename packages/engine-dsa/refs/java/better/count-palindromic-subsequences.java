import java.util.*;

class Solution {
    private String s;
    private long[][] memo;

    private long count(int i, int j) {
        if (i > j) return 0;
        if (i == j) return 1;
        if (memo[i][j] != -1) return memo[i][j];
        if (s.charAt(i) == s.charAt(j)) return memo[i][j] = count(i + 1, j) + count(i, j - 1) + 1;
        return memo[i][j] = count(i + 1, j) + count(i, j - 1) - count(i + 1, j - 1);
    }

    public int solve(String s) {
        this.s = s;
        int n = s.length();
        memo = new long[n][n];
        for (long[] row : memo) Arrays.fill(row, -1);
        return (int) count(0, n - 1);
    }
}
