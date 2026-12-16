import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int count = 0, n = nums.length;
        for (int i = 0; i < n; i++)
            for (int j = i; j < n; j++) {
                int xr = 0;
                for (int x = i; x <= j; x++) xr ^= nums[x];
                if (xr == k) count++;
            }
        return count;
    }
}
