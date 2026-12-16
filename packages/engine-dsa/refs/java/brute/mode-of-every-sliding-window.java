import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int[] out = new int[Math.max(0, nums.length - k + 1)];
        for (int s = 0; s + k <= nums.length; s++) {
            LinkedHashMap<Integer, Integer> cnt = new LinkedHashMap<>();
            for (int j = s; j < s + k; j++) cnt.merge(nums[j], 1, Integer::sum);
            int best = nums[s];
            for (Map.Entry<Integer, Integer> e : cnt.entrySet()) {
                int v = e.getKey(), f = e.getValue(), fb = cnt.get(best);
                if (f > fb || (f == fb && v < best)) best = v;
            }
            out[s] = best;
        }
        return out;
    }
}
