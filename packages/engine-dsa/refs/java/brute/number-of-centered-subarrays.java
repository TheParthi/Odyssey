import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int count = 0;
        for (int l = 0; l < nums.length; l++) {
            for (int r = l; r < nums.length; r++) {
                long sum = 0;
                for (int k = l; k <= r; k++) sum += nums[k];
                boolean found = false;
                for (int k = l; k <= r; k++) {
                    if (nums[k] == sum) found = true;
                }
                if (found) count++;
            }
        }
        return count;
    }
}
