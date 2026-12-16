import java.util.*;

class Solution {
    static long rev(long x) {
        long r = 0;
        while (x > 0) { r = r * 10 + x % 10; x /= 10; }
        return r;
    }

    public int solve(int[] nums) {
        Map<Long, Integer> want = new HashMap<>();
        int best = -1;
        for (int j = 0; j < nums.length; j++) {
            Integer i = want.get((long) nums[j]);
            if (i != null) {
                int d = j - i;
                if (best == -1 || d < best) best = d;
            }
            want.put(rev(nums[j]), j);
        }
        return best;
    }
}
