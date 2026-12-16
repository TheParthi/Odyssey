import java.util.*;

class Solution {
    private int[][] t;
    private Integer[][] memo;

    private int best(int r, int c) {
        if (r == t.length - 1) return t[r][c];
        if (memo[r][c] != null) return memo[r][c];
        int v = t[r][c] + Math.min(best(r + 1, c), best(r + 1, c + 1));
        memo[r][c] = v;
        return v;
    }

    public int solve(int[][] triangle) {
        t = triangle;
        memo = new Integer[t.length][];
        for (int r = 0; r < t.length; r++) memo[r] = new Integer[t[r].length];
        return best(0, 0);
    }
}
