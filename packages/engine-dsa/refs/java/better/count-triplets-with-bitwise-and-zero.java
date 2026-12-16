import java.util.*;

class Solution {
    public int solve(int[] nums) {
        Map<Integer, Integer> pairs = new HashMap<>();
        for (int x : nums) {
            for (int y : nums) {
                int both = x & y;
                pairs.merge(both, 1, Integer::sum);
            }
        }
        int count = 0;
        for (int z : nums) {
            for (Map.Entry<Integer, Integer> e : pairs.entrySet()) {
                if ((e.getKey() & z) == 0) count += e.getValue();
            }
        }
        return count;
    }
}
