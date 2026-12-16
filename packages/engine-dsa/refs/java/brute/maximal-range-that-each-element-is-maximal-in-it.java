import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] ans = new int[n];
        for (int i = 0; i < n; i++) {
            int l = i;
            while (l > 0 && nums[l - 1] < nums[i]) l--;
            int r = i;
            while (r < n - 1 && nums[r + 1] < nums[i]) r++;
            ans[i] = r - l + 1;
        }
        return ans;
    }
}
