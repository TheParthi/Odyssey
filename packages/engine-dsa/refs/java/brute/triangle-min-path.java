import java.util.*;

class Solution {
    private int[][] t;

    private int best(int r, int c) {
        if (r == t.length - 1) return t[r][c];
        return t[r][c] + Math.min(best(r + 1, c), best(r + 1, c + 1));
    }

    public int solve(int[][] triangle) {
        t = triangle;
        return best(0, 0);
    }
}
