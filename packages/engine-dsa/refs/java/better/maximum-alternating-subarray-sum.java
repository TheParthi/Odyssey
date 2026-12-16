class Solution {
    public int solve(int[] nums) {
        long best = nums[0];
        for (int i = 0; i < nums.length; i++) {
            long sum = 0; int sign = 1;
            for (int j = i; j < nums.length; j++) { sum += sign * nums[j]; sign = -sign; best = Math.max(best, sum); }
        }
        return (int) best;
    }
}
