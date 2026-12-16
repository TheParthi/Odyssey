import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Arrays.sort(nums);
        for (int i = 1; i + 1 < nums.length; i += 2) { int t = nums[i]; nums[i] = nums[i + 1]; nums[i + 1] = t; }
        return nums;
    }
}
