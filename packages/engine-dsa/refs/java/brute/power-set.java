import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        int n = nums.length;
        int[][] out = new int[1 << n][];
        for (int mask = 0; mask < (1 << n); mask++) {
            int[] sub = new int[Integer.bitCount(mask)];
            int t = 0;
            for (int k = 0; k < n; k++) if ((mask & (1 << k)) != 0) sub[t++] = nums[k];
            out[mask] = sub;
        }
        return out;
    }
}
