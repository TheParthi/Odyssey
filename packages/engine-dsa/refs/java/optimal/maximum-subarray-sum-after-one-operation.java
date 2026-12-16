import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long noOp = nums[0];
        long withOp = (long) nums[0] * nums[0];
        long best = withOp;
        for (int i = 1; i < nums.length; i++) {
            long x = nums[i];
            withOp = Math.max(withOp + x, Math.max(noOp, 0) + x * x);
            noOp = Math.max(noOp, 0) + x;
            best = Math.max(best, withOp);
        }
        return (int) best;
    }
}
