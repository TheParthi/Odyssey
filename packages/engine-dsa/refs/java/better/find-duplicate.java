import java.util.*;

class Solution {
    public int solve(int[] nums) {
        boolean[] seen = new boolean[nums.length];
        int i = 0;
        while (!seen[nums[i]]) { seen[nums[i]] = true; i++; }
        return nums[i];
    }
}
