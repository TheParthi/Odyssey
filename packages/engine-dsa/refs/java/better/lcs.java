import java.util.*;

class Solution {
    private String a, b;
    private int[][] memo;

    private int f(int i, int j) {
        if (i == 0 || j == 0) return 0;
        if (memo[i][j] != -1) return memo[i][j];
        return memo[i][j] = a.charAt(i - 1) == b.charAt(j - 1) ? 1 + f(i - 1, j - 1) : Math.max(f(i - 1, j), f(i, j - 1));
    }

    public int solve(String a, String b) {
        this.a = a;
        this.b = b;
        memo = new int[a.length() + 1][b.length() + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        return f(a.length(), b.length());
    }
}
