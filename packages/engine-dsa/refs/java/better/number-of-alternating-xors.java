class Solution {
    public int solve(int[] nums, int target1, int target2) {
        final int MOD = 1000000007;
        int n = nums.length;
        int[] pre = new int[n + 1];
        for (int i = 0; i < n; i++) pre[i + 1] = pre[i] ^ nums[i];
        long[] odd = new long[n + 1];
        long[] even = new long[n + 1];
        even[0] = 1;
        for (int i = 1; i <= n; i++) {
            for (int j = 0; j < i; j++) {
                int block = pre[i] ^ pre[j];
                if (block == target1) odd[i] = (odd[i] + even[j]) % MOD;
                else if (block == target2) even[i] = (even[i] + odd[j]) % MOD;
            }
        }
        return (int) ((odd[n] + even[n]) % MOD);
    }
}
