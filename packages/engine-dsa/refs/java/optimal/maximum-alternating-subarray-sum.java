class Solution {
    public int solve(int[] nums) {
        long NEG = -1000000000000000L;
        long plus = nums[0], minus = NEG, ans = nums[0];
        for (int i = 1; i < nums.length; i++) {
            long np = Math.max(minus + nums[i], nums[i]);
            long nm = plus - nums[i];
            plus = np; minus = nm;
            ans = Math.max(ans, Math.max(plus, minus));
        }
        return (int) ans;
    }
}
