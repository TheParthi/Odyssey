import java.util.*;

class Solution {
    private String s;
    private int[][] memo;

    private int ins(int i, int j) {
        if (i >= j) return 0;
        if (memo[i][j] != -1) return memo[i][j];
        if (s.charAt(i) == s.charAt(j)) return memo[i][j] = ins(i + 1, j - 1);
        return memo[i][j] = 1 + Math.min(ins(i + 1, j), ins(i, j - 1));
    }

    public int solve(String s) {
        this.s = s;
        int n = s.length();
        memo = new int[n][n];
        for (int[] row : memo) Arrays.fill(row, -1);
        return ins(0, n - 1);
    }
}
