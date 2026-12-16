class Solution {
    public int solve(int[] nums, int[] threshold) {
        boolean[] used = new boolean[nums.length];
        int total = 0;
        int step = 1;
        while (true) {
            int pick = -1;
            for (int i = 0; i < nums.length; i++) {
                if (!used[i] && threshold[i] <= step && (pick == -1 || nums[i] > nums[pick])) pick = i;
            }
            if (pick == -1) return total;
            used[pick] = true;
            total += nums[pick];
            step++;
        }
    }
}
