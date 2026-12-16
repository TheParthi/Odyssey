import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> out = new ArrayList<>();
        long max = Long.MIN_VALUE;
        for (int i = nums.length - 1; i >= 0; i--) {
            if (nums[i] > max) { out.add(nums[i]); max = nums[i]; }
        }
        Collections.reverse(out);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
