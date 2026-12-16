class Solution {
    private int[] nums, colors;

    private int go(int i, boolean tookPrev) {
        if (i == nums.length) return 0;
        int best = go(i + 1, false);
        if (!tookPrev || colors[i] != colors[i - 1]) {
            int take = nums[i] + go(i + 1, true);
            best = Math.max(best, take);
        }
        return best;
    }

    public int solve(int[] nums, int[] colors) {
        this.nums = nums;
        this.colors = colors;
        return go(0, false);
    }
}
