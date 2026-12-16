import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        if (nums.length == 0) return nums;
        int first = nums[0];
        for (int i = 1; i < nums.length; i++) nums[i - 1] = nums[i];
        nums[nums.length - 1] = first;
        return nums;
    }
}
