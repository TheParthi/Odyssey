import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] ans = new int[nums.length];
        for (int i = 0; i < nums.length; i++) {
            int found = -1;
            for (int j = i + 1; j < nums.length; j++) {
                if (nums[j] < nums[i]) { found = nums[j]; break; }
            }
            ans[i] = found;
        }
        return ans;
    }
}
