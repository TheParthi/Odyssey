class Solution {
    public int solve(int[] nums) {
        long count = 0;
        for (int i = 0; i < nums.length; i++)
            for (int j = i; j < nums.length; j++) {
                int product = 1;
                for (int t = i; t <= j; t++) product = product * (nums[t] % 2) % 2;
                if (product == 0) count++;
            }
        return (int) count;
    }
}
