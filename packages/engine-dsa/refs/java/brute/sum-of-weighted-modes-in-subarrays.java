import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        long total = 0;
        for (int s = 0; s + k <= nums.length; s++) {
            Map<Integer, Integer> count = new HashMap<>();
            for (int i = s; i < s + k; i++) count.merge(nums[i], 1, Integer::sum);
            int mode = 0, freq = 0;
            for (Map.Entry<Integer, Integer> e : count.entrySet()) {
                int v = e.getKey(), f = e.getValue();
                if (f > freq || (f == freq && v < mode)) {
                    mode = v;
                    freq = f;
                }
            }
            total += (long) mode * freq;
        }
        return (int) total;
    }
}
