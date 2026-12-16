import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        if (nums.length == 0) return nums;
        int[] out = new int[nums.length];
        for (int i = 1; i < nums.length; i++) out[i - 1] = nums[i];
        out[nums.length - 1] = nums[0];
        for (int i = 0; i < nums.length; i++) nums[i] = out[i];
        return nums;
    }
}
