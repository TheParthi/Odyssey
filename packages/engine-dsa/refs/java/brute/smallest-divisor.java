import java.util.*;

class Solution {
    public int solve(int[] nums, int limit) {
        int top = Arrays.stream(nums).max().getAsInt();
        for (int d = 1; d < top; d++) {
            long total = 0;
            for (int v : nums) total += (v + d - 1) / d;
            if (total <= limit) return d;
        }
        return top;
    }
}
