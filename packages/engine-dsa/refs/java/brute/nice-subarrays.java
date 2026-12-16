import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int total = 0;
        for (int i = 0; i < nums.length; i++) {
            int odd = 0;
            for (int j = i; j < nums.length; j++) {
                odd += nums[j] % 2;
                if (odd == k) total++;
            }
        }
        return total;
    }
}
