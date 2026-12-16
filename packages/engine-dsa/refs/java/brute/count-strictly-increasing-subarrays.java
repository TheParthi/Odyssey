import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int count = 0, n = nums.length;
        for (int i = 0; i < n; i++) {
            count++;
            for (int j = i + 1; j < n; j++) {
                if (nums[j] <= nums[j - 1]) break;
                count++;
            }
        }
        return count;
    }
}
