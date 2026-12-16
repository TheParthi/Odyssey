import java.util.*;

class Solution {
    public int solve(int[] nums, int[] costs) {
        int n = nums.length;
        final long INF = Long.MAX_VALUE / 4;
        long[] best = new long[n];
        Arrays.fill(best, INF);
        best[0] = 0;
        for (int i = 0; i < n; i++) {
            if (best[i] == INF) continue;
            int tallest = Integer.MIN_VALUE;
            int lowest = Integer.MAX_VALUE;
            for (int j = i + 1; j < n; j++) {
                boolean up = nums[i] <= nums[j] && tallest < nums[i];
                boolean down = nums[i] > nums[j] && lowest >= nums[i];
                if (up || down) best[j] = Math.min(best[j], best[i] + costs[j]);
                tallest = Math.max(tallest, nums[j]);
                lowest = Math.min(lowest, nums[j]);
            }
        }
        return (int) best[n - 1];
    }
}
