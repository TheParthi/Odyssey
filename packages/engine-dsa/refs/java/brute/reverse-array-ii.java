import java.util.*;

class Solution {
    private void go(int[] nums, int l, int r) {
        if (l >= r) return;
        int t = nums[l];
        nums[l] = nums[r];
        nums[r] = t;
        go(nums, l + 1, r - 1);
    }

    public int[] solve(int[] nums) {
        go(nums, 0, nums.length - 1);
        return nums;
    }
}
