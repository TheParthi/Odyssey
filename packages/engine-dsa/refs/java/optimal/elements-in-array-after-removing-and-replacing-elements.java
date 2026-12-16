import java.util.*;

class Solution {
    public int[] solve(int[] nums, int[][] queries) {
        int n = nums.length;
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int t = queries[q][0] % (2 * n), index = queries[q][1];
            if (t < n && index < n - t) ans[q] = nums[t + index];
            else if (t >= n && index < t - n) ans[q] = nums[index];
            else ans[q] = -1;
        }
        return ans;
    }
}
