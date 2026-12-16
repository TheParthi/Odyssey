import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long best = Long.MIN_VALUE;
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            long front = 0, back = 0;
            for (int j = 0; j <= i; j++) front += nums[j];
            for (int j = i; j < n; j++) back += nums[j];
            best = Math.max(best, Math.max(front, back));
        }
        return (int) best;
    }
}
