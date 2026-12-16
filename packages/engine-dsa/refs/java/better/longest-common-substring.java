import java.util.*;

class Solution {
    private String a, b;
    private int[][] memo;

    private int run(int i, int j) {
        if (i == 0 || j == 0 || a.charAt(i - 1) != b.charAt(j - 1)) return 0;
        if (memo[i][j] != -1) return memo[i][j];
        return memo[i][j] = 1 + run(i - 1, j - 1);
    }

    public int solve(String str1, String str2) {
        a = str1;
        b = str2;
        memo = new int[a.length() + 1][b.length() + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        int best = 0;
        for (int i = 1; i <= a.length(); i++)
            for (int j = 1; j <= b.length(); j++) best = Math.max(best, run(i, j));
        return best;
    }
}
