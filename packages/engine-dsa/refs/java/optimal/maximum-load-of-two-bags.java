class Solution {
    public int solve(int[] weights, int w1, int w2) {
        boolean[][] can = new boolean[w1 + 1][w2 + 1];
        can[0][0] = true;
        for (int wt : weights) {
            boolean[][] prev = can;
            can = new boolean[w1 + 1][w2 + 1];
            for (int x = 0; x <= w1; x++) for (int y = 0; y <= w2; y++)
                can[x][y] = prev[x][y] || (x >= wt && prev[x - wt][y]) || (y >= wt && prev[x][y - wt]);
        }
        int ans = 0;
        for (int x = 0; x <= w1; x++) for (int y = 0; y <= w2; y++) if (can[x][y]) ans = Math.max(ans, x + y);
        return ans;
    }
}
