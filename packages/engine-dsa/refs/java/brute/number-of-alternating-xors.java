class Solution {
    private static final int MOD = 1000000007;
    private int[] nums;
    private int target1, target2;

    private int count(int start, int want) {
        if (start == nums.length) return 1;
        int ways = 0;
        int x = 0;
        for (int end = start; end < nums.length; end++) {
            x ^= nums[end];
            if (x == want) {
                int next = want == target1 ? target2 : target1;
                ways = (ways + count(end + 1, next)) % MOD;
            }
        }
        return ways;
    }

    public int solve(int[] nums, int target1, int target2) {
        this.nums = nums;
        this.target1 = target1;
        this.target2 = target2;
        return count(0, target1);
    }
}
