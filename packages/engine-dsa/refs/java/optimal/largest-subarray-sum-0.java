import java.util.*;

class Solution {
    public int solve(int[] nums) {
        Map<Long, Integer> first = new HashMap<>();
        first.put(0L, -1);
        long sum = 0;
        int best = 0;
        for (int i = 0; i < nums.length; i++) {
            sum += nums[i];
            Integer f = first.get(sum);
            if (f != null) best = Math.max(best, i - f);
            else first.put(sum, i);
        }
        return best;
    }
}
