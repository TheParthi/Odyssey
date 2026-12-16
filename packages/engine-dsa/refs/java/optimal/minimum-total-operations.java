import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int ops = 0;
        for (int i = 1; i < nums.length; i++) if (nums[i] != nums[i - 1]) ops++;
        return ops;
    }
}
