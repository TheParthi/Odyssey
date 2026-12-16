class Solution {
    public int[] solve(int[] nums, int[][] queries) {
        final long MOD = 1000000007L;
        int n = nums.length, limit = (int) Math.ceil(Math.sqrt(n));
        long[][] suf = new long[Math.max(limit, 1)][];
        for (int y = 1; y < limit; y++) {
            suf[y] = new long[n];
            for (int i = n - 1; i >= 0; i--) suf[y][i] = (nums[i] + (i + y < n ? suf[y][i + y] : 0)) % MOD;
        }
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int x = queries[q][0], gap = queries[q][1];
            if (gap < limit) ans[q] = (int) suf[gap][x];
            else {
                long total = 0;
                for (int j = x; j < n; j += gap) total = (total + nums[j]) % MOD;
                ans[q] = (int) total;
            }
        }
        return ans;
    }
}
