import java.util.*;

class Solution {
    private String s;
    private int[][] memo;

    private int best(int i, int j) {
        if (i > j) return 0;
        if (i == j) return 1;
        if (memo[i][j] != -1) return memo[i][j];
        if (s.charAt(i) == s.charAt(j)) return memo[i][j] = 2 + best(i + 1, j - 1);
        return memo[i][j] = Math.max(best(i + 1, j), best(i, j - 1));
    }

    public int solve(String s) {
        this.s = s;
        int n = s.length();
        memo = new int[n][n];
        for (int[] row : memo) Arrays.fill(row, -1);
        return best(0, n - 1);
    }
}
