import java.util.*;

class Solution {
    int n;
    int[] nums;
    HashMap<Integer, Long> memo = new HashMap<>();
    long diff(int mask, boolean first) {
        if (mask == (1 << n) - 1) return 0;
        Long m = memo.get(mask);
        if (m != null) return m;
        long best = Long.MIN_VALUE;
        for (int i = 0; i < n; i++) {
            if ((mask & (1 << i)) != 0) continue;
            int x = nums[i];
            long gain = first ? (x % 2 == 0 ? x : 0) : (x % 2 == 1 ? x : 0);
            best = Math.max(best, gain - diff(mask | (1 << i), !first));
        }
        memo.put(mask, best);
        return best;
    }
    public String solve(int[] nums) {
        this.nums = nums;
        n = nums.length;
        long d = diff(0, true);
        if (d > 0) return "First";
        if (d < 0) return "Second";
        return "Draw";
    }
}
