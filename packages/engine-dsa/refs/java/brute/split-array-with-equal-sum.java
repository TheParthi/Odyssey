import java.util.*;

class Solution {
    public boolean solve(int[] nums) {
        int n = nums.length;
        long[] pre = new long[n + 1];
        for (int x = 0; x < n; x++) pre[x + 1] = pre[x] + nums[x];
        for (int i = 1; i < n; i++) {
            for (int j = i + 2; j < n; j++) {
                for (int k = j + 2; k < n - 1; k++) {
                    long a = pre[i];
                    long b = pre[j] - pre[i + 1];
                    long c = pre[k] - pre[j + 1];
                    long d = pre[n] - pre[k + 1];
                    if (a == b && b == c && c == d) return true;
                }
            }
        }
        return false;
    }
}
