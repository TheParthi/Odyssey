import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        Map<Integer, Integer> seen = new HashMap<>();
        seen.put(0, 1);
        int xr = 0, count = 0;
        for (int v : nums) {
            xr ^= v;
            count += seen.getOrDefault(xr ^ k, 0);
            seen.merge(xr, 1, Integer::sum);
        }
        return count;
    }
}
