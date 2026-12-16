import java.util.*;

class Solution {
    public boolean solve(int[] nums) {
        int n = nums.length;
        long lo = nums[0];
        for (int i = 1; i < n; i++) {
            if (nums[i] < lo) {
                lo = nums[i];
            }
        }
        for (long v = lo; v < lo + n; v++) {
            boolean found = false;
            for (int j = 0; j < n; j++) {
                if (nums[j] == v) {
                    found = true;
                }
            }
            if (!found) {
                return false;
            }
        }
        return true;
    }
}
