import java.util.*;

class Solution {
    public boolean solve(int[] nums, int k) {
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            long sum = nums[i];
            for (int j = i + 1; j < n; j++) {
                sum += nums[j];
                if (sum % k == 0) return true;
            }
        }
        return false;
    }
}
