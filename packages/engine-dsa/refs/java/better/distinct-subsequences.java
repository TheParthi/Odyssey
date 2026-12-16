import java.util.*;

class Solution {
    private static final int MOD = 1000000007;
    private String s, t;
    private int[][] memo;

    private int ways(int i, int j) {
        if (j == 0) return 1;
        if (i < j) return 0;
        if (memo[i][j] != -1) return memo[i][j];
        if (s.charAt(i - 1) == t.charAt(j - 1)) return memo[i][j] = (int) (((long) ways(i - 1, j - 1) + ways(i - 1, j)) % MOD);
        return memo[i][j] = ways(i - 1, j);
    }

    public int solve(String s, String t) {
        this.s = s;
        this.t = t;
        memo = new int[s.length() + 1][t.length() + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        return ways(s.length(), t.length());
    }
}
