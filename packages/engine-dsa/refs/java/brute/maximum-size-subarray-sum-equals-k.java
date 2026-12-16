import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int best = 0;
        for (int i = 0; i < nums.length; i++) {
            long sum = 0;
            for (int j = i; j < nums.length; j++) {
                sum += nums[j];
                if (sum == k && j - i + 1 > best) {
                    best = j - i + 1;
                }
            }
        }
        return best;
    }
}
