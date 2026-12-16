import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long total = 0, keep = Long.MAX_VALUE;
        for (int x : nums) total += x;
        if (nums.length % 2 == 1) for (int x : nums) keep = Math.min(keep, x);
        else for (int i = 0; i + 1 < nums.length; i++) keep = Math.min(keep, (long) nums[i] + nums[i + 1]);
        return (int) (total - keep);
    }
}
