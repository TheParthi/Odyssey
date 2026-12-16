import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int cnt = Math.max(0, nums.length - k + 1);
        int[] out = new int[cnt];
        for (int i = 0; i + k <= nums.length; i++) {
            int best = nums[i];
            for (int j = i + 1; j < i + k; j++) if (nums[j] > best) best = nums[j];
            out[i] = best;
        }
        return out;
    }
}
