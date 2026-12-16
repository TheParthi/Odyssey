import java.util.*;

class Solution {
    public int solve(int[] nums, int goal) {
        int total = 0;
        for (int i = 0; i < nums.length; i++) {
            int sum = 0;
            for (int j = i; j < nums.length; j++) {
                sum += nums[j];
                if (sum == goal) total++;
            }
        }
        return total;
    }
}
