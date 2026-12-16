import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int total = 0;
        for (int i = 0; i < nums.length; i++) {
            int or = 0;
            for (int j = i; j < nums.length; j++) {
                or |= nums[j];
                boolean found = false;
                for (int t = i; t <= j; t++) {
                    if (nums[t] == or) found = true;
                }
                if (found) total++;
            }
        }
        return total;
    }
}
