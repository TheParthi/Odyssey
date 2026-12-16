import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        for (int k = 0; k < n; k++) {
            int slot = Math.abs(nums[k]) - 1;
            if (nums[slot] > 0) nums[slot] = -nums[slot];
        }
        List<Integer> m = new ArrayList<>();
        for (int k = 0; k < n; k++) if (nums[k] > 0) m.add(k + 1);
        int[] r = new int[m.size()];
        for (int i = 0; i < r.length; i++) r[i] = m.get(i);
        return r;
    }
}
