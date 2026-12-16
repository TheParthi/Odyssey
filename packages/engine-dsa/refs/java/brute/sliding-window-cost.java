import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int[] out = new int[Math.max(0, nums.length - k + 1)];
        for (int i = 0; i + k <= nums.length; i++) {
            int[] w = Arrays.copyOfRange(nums, i, i + k);
            Arrays.sort(w);
            int med = w[(k - 1) >> 1];
            long cost = 0;
            for (int j = 0; j < k; j++) cost += Math.abs((long) w[j] - med);
            out[i] = (int) cost;
        }
        return out;
    }
}
