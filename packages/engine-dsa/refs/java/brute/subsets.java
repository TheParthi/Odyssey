import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] out = new int[1 << n];
        for (int mask = 0; mask < (1 << n); mask++) {
            int sum = 0;
            for (int k = 0; k < n; k++) if ((mask & (1 << k)) != 0) sum += nums[k];
            out[mask] = sum;
        }
        Arrays.sort(out);
        return out;
    }
}
