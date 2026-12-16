import java.util.*;

class Solution {
    private void back(int[] nums, int i, List<Integer> out) {
        if (i < 0) return;
        out.add(nums[i]);
        back(nums, i - 1, out);
    }

    public String solve(int[] nums) {
        List<Integer> out = new ArrayList<>();
        back(nums, nums.length - 1, out);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < out.size(); i++) {
            if (i > 0) sb.append(' ');
            sb.append(out.get(i));
        }
        return sb.toString();
    }
}
