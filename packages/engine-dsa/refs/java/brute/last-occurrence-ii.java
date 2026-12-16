class Solution {
    private int[] nums;
    private int target;

    private int scan(int i, int best) {
        if (i == nums.length) return best;
        if (nums[i] == target) best = i;
        return scan(i + 1, best);
    }

    public int solve(int[] nums, int target) {
        this.nums = nums;
        this.target = target;
        return scan(0, -1);
    }
}
