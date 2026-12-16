import java.util.*;

class Solution {
    private int count(int[] nums, int target, int i, int found) {
        if (i == nums.length) return found;
        if (nums[i] == target) return count(nums, target, i + 1, found + 1);
        return count(nums, target, i + 1, found);
    }

    public int solve(int[] nums, int target) {
        return count(nums, target, 0, 0);
    }
}
