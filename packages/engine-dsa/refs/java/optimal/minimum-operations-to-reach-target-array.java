import java.util.*;

class Solution {
    public int solve(int[] nums, int[] target) {
        Set<Integer> values = new HashSet<>();
        for (int i = 0; i < nums.length; i++) if (nums[i] != target[i]) values.add(nums[i]);
        return values.size();
    }
}
