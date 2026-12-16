class Solution {
    public int solve(int[] nums) {
        final long MOD = 1000000007L;
        long total = 0;
        int n = nums.length;
        for (int i = 0; i < n; i++)
            for (int j = i; j < n; j++) {
                int step = j > i ? nums[i + 1] - nums[i] : 1;
                boolean ok = step == 1 || step == -1;
                long sum = nums[i];
                for (int k = i + 1; k <= j; k++) { if (nums[k] - nums[k - 1] != step) ok = false; sum += nums[k]; }
                if (ok) total = (total + sum) % MOD;
            }
        return (int) total;
    }
}
