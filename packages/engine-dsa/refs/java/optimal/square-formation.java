import java.util.*;

class Solution {
    public int solve(int a, int b) {
        int[][] dp = new int[a + 1][b + 1];
        for (int w = 1; w <= a; w++) {
            for (int h = 1; h <= b; h++) {
                if (w == h) continue;
                int best = w * h;
                for (int x = 1; x < w; x++) best = Math.min(best, 1 + dp[x][h] + dp[w - x][h]);
                for (int y = 1; y < h; y++) best = Math.min(best, 1 + dp[w][y] + dp[w][h - y]);
                dp[w][h] = best;
            }
        }
        return dp[a][b];
    }
}
