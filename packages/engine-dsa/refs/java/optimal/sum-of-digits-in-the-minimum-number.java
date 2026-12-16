class Solution {
    public int solve(int[] nums) {
        int smallest = nums[0];
        for (int i = 1; i < nums.length; i++) if (nums[i] < smallest) smallest = nums[i];
        int sum = 0;
        for (int m = smallest; m > 0; m /= 10) sum += m % 10;
        return sum % 2 == 0 ? 1 : 0;
    }
}
