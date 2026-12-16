class Solution {
    public String solve(int[] nums) {
        StringBuilder sb = new StringBuilder();
        go(nums, 0, sb);
        return sb.toString();
    }
    void go(int[] nums, int i, StringBuilder sb) {
        if (i == nums.length) return;
        if (i > 0) sb.append(' ');
        sb.append(nums[i]);
        go(nums, i + 1, sb);
    }
}
