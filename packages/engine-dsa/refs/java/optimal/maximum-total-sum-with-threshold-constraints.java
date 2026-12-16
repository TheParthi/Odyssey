import java.util.*;

class Solution {
    public int solve(int[] nums, int[] threshold) {
        int n = nums.length;
        int[] count = new int[n + 2];
        for (int t : threshold) count[t]++;
        int open = 0, stop = 1;
        while (stop <= n) {
            open += count[stop];
            if (open < stop) break;
            stop++;
        }
        long total = 0;
        for (int i = 0; i < n; i++) if (threshold[i] <= stop) total += nums[i];
        return (int) total;
    }
}
