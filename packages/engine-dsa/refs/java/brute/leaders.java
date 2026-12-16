import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> out = new ArrayList<>();
        for (int i = 0; i < nums.length; i++) {
            boolean leader = true;
            for (int j = i + 1; j < nums.length; j++) if (nums[j] >= nums[i]) { leader = false; break; }
            if (leader) out.add(nums[i]);
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
