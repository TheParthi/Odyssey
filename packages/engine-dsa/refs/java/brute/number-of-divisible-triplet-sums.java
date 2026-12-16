import java.util.*;

class Solution {
    public int solve(int[] nums, int d) {
        int count = 0;
        for (int i = 0; i < nums.length; i++)
            for (int j = i + 1; j < nums.length; j++)
                for (int k = j + 1; k < nums.length; k++) {
                    long sum = (long) nums[i] + nums[j] + nums[k];
                    if (sum % d == 0) count++;
                }
        return count;
    }
}
