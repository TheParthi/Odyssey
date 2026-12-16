import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int count = 0, n = nums.length;
        for (int l = 0; l < n; l++) {
            Set<Long> seen = new HashSet<>();
            long sum = 0;
            for (int r = l; r < n; r++) {
                sum += nums[r];
                seen.add((long) nums[r]);
                if (seen.contains(sum)) count++;
            }
        }
        return count;
    }
}
