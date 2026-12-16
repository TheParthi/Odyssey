import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int best = nums[0], bestCount = 0;
        for (int x : nums) {
            int count = 0;
            for (int y : nums) if (y == x) count++;
            if (count > bestCount || (count == bestCount && x < best)) { best = x; bestCount = count; }
        }
        return best;
    }
}
