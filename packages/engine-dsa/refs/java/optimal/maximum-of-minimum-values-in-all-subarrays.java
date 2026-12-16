import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length, sp = 0;
        int[] ans = new int[n];
        Arrays.fill(ans, -1);
        int[] st = new int[n];
        for (int i = 0; i <= n; i++) {
            while (sp > 0 && (i == n || nums[i] <= nums[st[sp - 1]])) {
                int top = st[--sp];
                int left = sp > 0 ? st[sp - 1] : -1;
                int span = i - left - 1;
                ans[span - 1] = Math.max(ans[span - 1], nums[top]);
            }
            if (i < n) st[sp++] = i;
        }
        for (int k = n - 2; k >= 0; k--) ans[k] = Math.max(ans[k], ans[k + 1]);
        return ans;
    }
}
