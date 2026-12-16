import java.util.*;

class Solution {
    String s; int[][] memo;
    int del(int i, int j) {
        if (i >= j) return 0;
        if (memo[i][j] != -1) return memo[i][j];
        if (s.charAt(i) == s.charAt(j)) memo[i][j] = del(i + 1, j - 1);
        else memo[i][j] = 1 + Math.min(del(i + 1, j), del(i, j - 1));
        return memo[i][j];
    }
    public boolean solve(String s, int k) {
        this.s = s; int n = s.length();
        memo = new int[n][n]; for (int[] r : memo) Arrays.fill(r, -1);
        return del(0, n - 1) <= k;
    }
}
