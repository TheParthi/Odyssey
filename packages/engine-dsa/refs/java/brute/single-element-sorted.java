import java.util.*;

class Solution {
    public int solve(int[] nums) {
        for (int i = 0; i < nums.length - 1; i += 2) if (nums[i] != nums[i + 1]) return nums[i];
        return nums[nums.length - 1];
    }
}
