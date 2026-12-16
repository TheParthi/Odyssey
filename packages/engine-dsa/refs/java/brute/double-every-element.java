class Solution {
    public int[] solve(int[] nums) {
        int[] doubled = new int[nums.length];
        for (int i = 0; i < nums.length; i++) doubled[i] = nums[i] * 2;
        for (int i = 0; i < nums.length; i++) nums[i] = doubled[i];
        return nums;
    }
}
