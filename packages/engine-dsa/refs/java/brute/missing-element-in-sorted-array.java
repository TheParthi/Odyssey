import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        Set<Integer> present = new HashSet<>();
        for (int v : nums) present.add(v);
        int missing = 0, x = nums[0];
        while (missing < k) {
            x++;
            if (!present.contains(x)) missing++;
        }
        return x;
    }
}
