class Solution {
    public int solve(int[] nums) {
        long prev2 = 0, prev1 = nums[0];
        for (int i = 1; i < nums.length; i++) {
            long take = nums[i] + prev2;
            prev2 = prev1;
            prev1 = Math.max(take, prev1);
        }
        return (int) prev1;
    }
}
