class Solution {
    public boolean solve(int[] nums, int k) {
        long most = 0;
        for (int i = 0; i < nums.length; i++) {
            int count = 0;
            for (int j = 0; j < nums.length; j++) if (nums[j] == nums[i]) count++;
            most = Math.max(most, count);
        }
        return most * k <= nums.length;
    }
}
