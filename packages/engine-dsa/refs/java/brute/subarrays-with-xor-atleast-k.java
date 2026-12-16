import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int total = 0;
        for (int i = 0; i < nums.length; i++) {
            int x = 0;
            for (int j = i; j < nums.length; j++) { x ^= nums[j]; if (x >= k) total++; }
        }
        return total;
    }
}
