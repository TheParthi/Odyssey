import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] ans = new int[n];
        Arrays.fill(ans, -1);
        for (int s = 0; s < n; s++) {
            int low = nums[s];
            for (int e = s; e < n; e++) {
                if (nums[e] < low) low = nums[e];
                if (low > ans[e - s]) ans[e - s] = low;
            }
        }
        return ans;
    }
}
