import java.util.*;

class Solution {
    public int solve(int[] nums) {
        Map<Integer, Integer> freq = new HashMap<>();
        for (int x : nums) freq.merge(x, 1, Integer::sum);
        return Collections.max(freq.values()) + Collections.min(freq.values());
    }
}
