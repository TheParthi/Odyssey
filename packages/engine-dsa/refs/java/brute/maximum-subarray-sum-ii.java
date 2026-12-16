class Solution {
    public long solve(int[] nums, int a, int b) {
        long best = Long.MIN_VALUE;
        for (int i = 0; i < nums.length; i++) {
            long sum = 0;
            for (int j = i; j < nums.length && j - i + 1 <= b; j++) {
                sum += nums[j];
                if (j - i + 1 >= a && sum > best) best = sum;
            }
        }
        return best;
    }
}
