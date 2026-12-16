class Solution {
    public int solve(int[] nums) {
        final long MOD = 1000000007L;
        int n = nums.length;
        long[] upCount = new long[n], upSum = new long[n], downCount = new long[n], downSum = new long[n];
        long total = 0;
        for (int i = 0; i < n; i++) {
            upCount[i] = 1; downCount[i] = 1;
            for (int j = 0; j < i; j++) {
                if (nums[j] == nums[i] - 1) { upCount[i] = (upCount[i] + upCount[j]) % MOD; upSum[i] = (upSum[i] + upSum[j]) % MOD; }
                if (nums[j] == nums[i] + 1) { downCount[i] = (downCount[i] + downCount[j]) % MOD; downSum[i] = (downSum[i] + downSum[j]) % MOD; }
            }
            upSum[i] = (upSum[i] + (long) nums[i] * upCount[i]) % MOD;
            downSum[i] = (downSum[i] + (long) nums[i] * downCount[i]) % MOD;
            total = ((total + upSum[i] + downSum[i] - nums[i]) % MOD + MOD) % MOD;
        }
        return (int) total;
    }
}
