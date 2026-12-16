import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        int total = 0;
        for (int i = 0; i < nums.length; i++) {
            Set<Integer> seen = new HashSet<>();
            for (int j = i; j < nums.length; j++) {
                seen.add(nums[j]);
                if (seen.size() > k) break;
                if (seen.size() == k) total++;
            }
        }
        return total;
    }
}
