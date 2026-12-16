import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int blocks = 1;
        for (int i = 1; i < nums.length; i++) if (nums[i] != nums[i - 1]) blocks++;
        return blocks;
    }
}
