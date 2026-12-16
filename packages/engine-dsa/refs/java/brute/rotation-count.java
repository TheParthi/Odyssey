import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int at = 0;
        for (int i = 1; i < nums.length; i++) if (nums[i] < nums[at]) at = i;
        return at;
    }
}
