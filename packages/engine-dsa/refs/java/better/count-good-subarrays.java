import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int total = 0;
        for (int i = 0; i < nums.length; i++) {
            int or = 0;
            Set<Integer> inside = new HashSet<>();
            for (int j = i; j < nums.length; j++) {
                or |= nums[j];
                inside.add(nums[j]);
                if (inside.contains(or)) total++;
            }
        }
        return total;
    }
}
