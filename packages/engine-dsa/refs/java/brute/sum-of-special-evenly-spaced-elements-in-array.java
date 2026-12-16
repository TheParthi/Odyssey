class Solution {
    public int[] solve(int[] nums, int[][] queries) {
        final long MOD = 1000000007L;
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            long total = 0;
            for (int j = queries[q][0]; j < nums.length; j += queries[q][1]) total = (total + nums[j]) % MOD;
            ans[q] = (int) total;
        }
        return ans;
    }
}
