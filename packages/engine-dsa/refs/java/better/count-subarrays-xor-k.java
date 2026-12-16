import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int count = 0, n = nums.length;
        for (int i = 0; i < n; i++) {
            int xr = 0;
            for (int j = i; j < n; j++) {
                xr ^= nums[j];
                if (xr == k) count++;
            }
        }
        return count;
    }
}
