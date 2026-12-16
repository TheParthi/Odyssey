class Solution {
    public boolean solve(int[] nums) {
        int n = nums.length;
        for (int i = 0; 2 * i + 1 < n; i++) {
            int l = 2 * i + 1, r = 2 * i + 2;
            if (nums[i] > nums[l]) return false;
            if (r < n && nums[i] > nums[r]) return false;
        }
        return true;
    }
}
