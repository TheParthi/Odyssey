import java.util.*;

class Solution {
    private int back(int[] nums, int target, int i) {
        if (i < 0) return -1;
        if (nums[i] == target) return i;
        return back(nums, target, i - 1);
    }

    public int solve(int[] nums, int target) {
        return back(nums, target, nums.length - 1);
    }
}
