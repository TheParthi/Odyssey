import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] out = new int[nums.length];
        for (int i = 0; i < nums.length; i++) {
            Set<Integer> smaller = new HashSet<>();
            for (int y : nums) if (y < nums[i]) smaller.add(y);
            out[i] = smaller.size() + 1;
        }
        return out;
    }
}
