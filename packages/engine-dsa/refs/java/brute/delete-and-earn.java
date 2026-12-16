import java.util.*;

class Solution {
    private int[] nums;
    private int[] vals;

    private int best(int i, int lastTaken) {
        if (i == vals.length) return 0;
        int v = vals[i];
        int skip = best(i + 1, lastTaken);
        if (lastTaken == v - 1) return skip;
        int count = 0;
        for (int x : nums) if (x == v) count++;
        int take = count * v + best(i + 1, v);
        return Math.max(skip, take);
    }

    public int solve(int[] nums) {
        this.nums = nums;
        this.vals = Arrays.stream(nums).distinct().sorted().toArray();
        return best(0, -1);
    }
}
