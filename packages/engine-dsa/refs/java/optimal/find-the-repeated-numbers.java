import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> twice = new ArrayList<>();
        for (int j = 0; j < nums.length; j++) {
            int v = Math.abs(nums[j]);
            if (nums[v - 1] < 0) twice.add(v);
            else nums[v - 1] = -nums[v - 1];
        }
        int[] out = new int[twice.size()];
        for (int i = 0; i < out.length; i++) out[i] = twice.get(i);
        return out;
    }
}
