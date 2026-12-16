import java.util.*;

class Solution {
    private int[] nums;

    private boolean canReach(int i) {
        if (i >= nums.length - 1) return true;
        for (int step = nums[i]; step >= 1; step--) if (canReach(i + step)) return true;
        return false;
    }

    public boolean solve(int[] nums) {
        this.nums = nums;
        return canReach(0);
    }
}
