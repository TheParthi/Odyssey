import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        int n = nums.length;
        int[][] out = new int[1 << n][];
        for (int mask = 0; mask < (1 << n); mask++) {
            int[] subset = new int[Integer.bitCount(mask)];
            int k = 0;
            for (int i = 0; i < n; i++) if ((mask & (1 << i)) != 0) subset[k++] = nums[i];
            out[mask] = subset;
        }
        return out;
    }
}