class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int[] dp = new int[n + 1];
        for (int i = n - 1; i >= 0; i--) {
            boolean[] seen = new boolean[n + 2];
            int mex = 0;
            for (int j = i; j < n; j++) {
                if (nums[j] < n + 2) seen[nums[j]] = true;
                while (seen[mex]) mex++;
                dp[i] = Math.max(dp[i], mex + dp[j + 1]);
            }
        }
        return dp[0];
    }
}
