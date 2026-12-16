class Solution {
    public int solve(int[] nums, int target) {
        int n = nums.length;
        int best = -1;
        for (int mask = 0; mask < (1 << n); mask++) {
            int xor = 0;
            int kept = 0;
            for (int i = 0; i < n; i++) {
                if (((mask >> i) & 1) == 1) {
                    xor ^= nums[i];
                    kept++;
                }
            }
            if (xor == target && kept > best) best = kept;
        }
        return best == -1 ? -1 : n - best;
    }
}
