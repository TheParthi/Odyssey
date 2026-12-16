import java.util.*;

class Solution {
    public int solve(int[] nums, int[] colors) {
        long before = 0, last = nums[0];
        for (int i = 1; i < nums.length; i++) {
            long here = Math.max(last, before + nums[i]);
            if (colors[i] != colors[i - 1]) here = last + nums[i];
            before = last;
            last = here;
        }
        return (int) last;
    }
}
