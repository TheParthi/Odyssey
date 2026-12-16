class Solution {
    public int[] solve(int[] nums) {
        int best = -1;
        int count = 0;
        for (int i = 0; i < nums.length; i++) {
            for (int j = i + 1; j < nums.length; j++) {
                int diff = Math.abs(nums[i] - nums[j]);
                if (diff > best) {
                    best = diff;
                    count = 1;
                } else if (diff == best) {
                    count++;
                }
            }
        }
        return new int[] {best, count};
    }
}
