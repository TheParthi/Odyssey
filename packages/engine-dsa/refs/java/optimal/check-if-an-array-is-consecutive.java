import java.util.*;

class Solution {
    public boolean solve(int[] nums) {
        Set<Integer> seen = new HashSet<>();
        long lo = nums[0], hi = nums[0];
        for (int x : nums) {
            if (!seen.add(x)) return false;
            lo = Math.min(lo, x);
            hi = Math.max(hi, x);
        }
        return hi - lo + 1 == nums.length;
    }
}
