import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        Map<Long, Integer> seen = new HashMap<>();
        seen.put(0L, 1);
        long prefix = 0;
        int count = 0;
        for (int x : nums) {
            prefix += x;
            long rem = ((prefix % k) + k) % k;
            int c = seen.getOrDefault(rem, 0);
            count += c;
            seen.put(rem, c + 1);
        }
        return count;
    }
}
