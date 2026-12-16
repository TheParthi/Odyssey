import java.util.*;

class Solution {
    public int solve(int[] nums, int k, int q) {
        int count = 0, n = nums.length;
        for (int i = 0; i < n; i++)
            for (int j = i; j < n; j++) {
                if (nums[j] > q) break;
                if (j - i + 1 >= k) count++;
            }
        return count;
    }
}
