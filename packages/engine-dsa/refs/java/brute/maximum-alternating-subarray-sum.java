class Solution {
    public int solve(int[] nums) {
        long best = nums[0];
        for (int i = 0; i < nums.length; i++)
            for (int j = i; j < nums.length; j++) {
                long sum = 0; int sign = 1;
                for (int k = i; k <= j; k++) { sum += sign * nums[k]; sign = -sign; }
                if (sum > best) best = sum;
            }
        return (int) best;
    }
}
