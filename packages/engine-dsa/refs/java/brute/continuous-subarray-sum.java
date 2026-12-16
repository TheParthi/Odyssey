import java.util.*;

class Solution {
    public boolean solve(int[] nums, int k) {
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                long sum = 0;
                for (int t = i; t <= j; t++) sum += nums[t];
                if (sum % k == 0) return true;
            }
        }
        return false;
    }
}
