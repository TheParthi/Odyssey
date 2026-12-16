import java.util.*;

class Solution {
    public boolean solve(int[] nums) {
        int n = nums.length;
        long[] pre = new long[n + 1];
        for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + nums[i];
        for (int j = 3; j < n - 3; j++) {
            Set<Long> seen = new HashSet<>();
            for (int i = 1; i < j - 1; i++) if (pre[i] == pre[j] - pre[i + 1]) seen.add(pre[i]);
            for (int k = j + 2; k < n - 1; k++) {
                long c = pre[k] - pre[j + 1];
                if (c == pre[n] - pre[k + 1] && seen.contains(c)) return true;
            }
        }
        return false;
    }
}
