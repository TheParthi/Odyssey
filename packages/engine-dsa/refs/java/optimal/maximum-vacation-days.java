class Solution {
    public int solve(int[][] flights, int[][] days) {
        int n = flights.length, k = days[0].length;
        int[] dp = new int[n];
        for (int week = k - 1; week >= 0; week--) {
            int[] cur = new int[n];
            for (int city = 0; city < n; city++)
                for (int nx = 0; nx < n; nx++)
                    if (nx == city || flights[city][nx] == 1) cur[city] = Math.max(cur[city], days[nx][week] + dp[nx]);
            dp = cur;
        }
        return dp[0];
    }
}
