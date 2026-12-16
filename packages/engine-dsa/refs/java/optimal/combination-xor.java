import java.util.*;

class Solution {
    public int[][] solve(int[] nums, int k) {
        int n = nums.length;
        int[] xr = new int[1 << n];
        List<int[]> result = new ArrayList<>();
        for (int mask = 1; mask < (1 << n); mask++) {
            int low = mask & -mask;
            xr[mask] = xr[mask ^ low] ^ nums[Integer.numberOfTrailingZeros(low)];
            if (xr[mask] == k) {
                int[] pick = new int[Integer.bitCount(mask)];
                for (int j = 0, t = 0; j < n; j++) if (((mask >> j) & 1) == 1) pick[t++] = nums[j];
                result.add(pick);
            }
        }
        return result.toArray(new int[0][]);
    }
}
