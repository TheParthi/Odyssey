import java.util.*;

class Solution {
    public int solve(int[] nums) {
        Map<Integer, Integer> freq = new LinkedHashMap<>();
        for (int x : nums) freq.merge(x, 1, Integer::sum);
        int best = 0, bestCount = 0;
        for (Map.Entry<Integer, Integer> e : freq.entrySet()) {
            int x = e.getKey(), c = e.getValue();
            if (c > bestCount || (c == bestCount && x < best)) { best = x; bestCount = c; }
        }
        return best;
    }
}
