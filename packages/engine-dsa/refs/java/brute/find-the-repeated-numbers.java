import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> twice = new ArrayList<>();
        for (int j = 0; j < nums.length; j++)
            for (int i = 0; i < j; i++) if (nums[i] == nums[j]) twice.add(nums[j]);
        int[] out = new int[twice.size()];
        for (int i = 0; i < out.length; i++) out[i] = twice.get(i);
        return out;
    }
}
