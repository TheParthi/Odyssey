class Solution {
    public int solve(int[] nums, int[] queries) {
        int n = nums.length, m = queries.length, best = 0;
        int[][] f = new int[n + 1][n + 1];
        for (int i = 0; i <= n; i++)
            for (int j = 0; i + j <= n; j++) {
                if (i > 0) { int k = f[i - 1][j]; f[i][j] = Math.max(f[i][j], k < m && nums[i - 1] >= queries[k] ? k + 1 : k); }
                if (j > 0) { int k = f[i][j - 1]; f[i][j] = Math.max(f[i][j], k < m && nums[n - j] >= queries[k] ? k + 1 : k); }
                best = Math.max(best, f[i][j]);
            }
        return best;
    }
}
