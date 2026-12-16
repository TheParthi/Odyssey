import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int count = 0, n = nums.length;
        for (int i = 0; i < n; i++) {
            boolean ok = true;
            for (int j = 0; j < n; j++) if ((j < i && nums[j] > nums[i]) || (j > i && nums[j] < nums[i])) ok = false;
            if (ok) count++;
        }
        return count;
    }
}
