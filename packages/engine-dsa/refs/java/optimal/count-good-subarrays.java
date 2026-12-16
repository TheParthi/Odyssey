import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        int mx = 0;
        for (int v : nums) mx = Math.max(mx, v);
        int B = Math.max(1, 32 - Integer.numberOfLeadingZeros(mx));
        int[] left = new int[n];
        int[] last = new int[B];
        Arrays.fill(last, -1);
        Map<Integer, Integer> lastSame = new HashMap<>();
        for (int p = 0; p < n; p++) {
            int wall = lastSame.getOrDefault(nums[p], -1);
            for (int b = 0; b < B; b++) {
                if (((nums[p] >> b) & 1) == 0) wall = Math.max(wall, last[b]);
                else last[b] = p;
            }
            left[p] = wall;
            lastSame.put(nums[p], p);
        }
        int[] next = new int[B];
        Arrays.fill(next, n);
        long total = 0;
        for (int p = n - 1; p >= 0; p--) {
            int wall = n;
            for (int b = 0; b < B; b++) {
                if (((nums[p] >> b) & 1) == 0) wall = Math.min(wall, next[b]);
                else next[b] = p;
            }
            total += (long) (p - left[p]) * (wall - p);
        }
        return (int) total;
    }
}
