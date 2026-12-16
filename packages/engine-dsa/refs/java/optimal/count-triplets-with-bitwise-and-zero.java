import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int mx = 0;
        for (int v : nums) mx = Math.max(mx, v);
        int full = 1;
        while (full < mx) full = full * 2 + 1;
        Map<Integer, Integer> pairs = new HashMap<>();
        for (int x : nums) for (int y : nums) pairs.merge(x & y, 1, Integer::sum);
        long count = 0;
        for (int z : nums) {
            int free = full & ~z;
            int sub = free;
            while (true) {
                count += pairs.getOrDefault(sub, 0);
                if (sub == 0) break;
                sub = (sub - 1) & free;
            }
        }
        return (int) count;
    }
}
