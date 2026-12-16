import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int count = 0;
        for (int i = 0; i < nums.length; i++) {
            Set<Integer> seen = new HashSet<>();
            for (int j = i; j < nums.length; j++) {
                if (!seen.add(nums[j])) break;
                count++;
            }
        }
        return count;
    }
}
