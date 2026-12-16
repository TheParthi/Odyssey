class Solution {
    public String solve(int[] nums) {
        int n = nums.length;
        int p = 0, end = p + n;
        StringBuilder sb = new StringBuilder();
        for (int q = p; q < end; q++) {
            if (q > p) sb.append(' ');
            sb.append(nums[q]);
        }
        return sb.toString();
    }
}
