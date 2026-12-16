import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length, most = 1;
        for (int mask = 0; mask < (1 << (n - 1)); mask++) {
            List<Long> blocks = new ArrayList<>();
            long sum = nums[0];
            for (int g = 1; g < n; g++) {
                if (((mask >> (g - 1)) & 1) == 1) {
                    blocks.add(sum);
                    sum = nums[g];
                } else sum += nums[g];
            }
            blocks.add(sum);
            boolean pal = true;
            for (int a = 0, b = blocks.size() - 1; a < b; a++, b--) if (!blocks.get(a).equals(blocks.get(b))) pal = false;
            if (pal && blocks.size() > most) most = blocks.size();
        }
        return n - most;
    }
}
