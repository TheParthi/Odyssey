import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        List<Long> a = new ArrayList<>();
        for (int v : nums) a.add((long) v);
        int ops = 0;
        while (a.size() >= 2) {
            int m = 0;
            for (int j = 1; j < a.size(); j++) if (a.get(j) < a.get(m)) m = j;
            if (a.get(m) >= target) return ops;
            long x = a.remove(m);
            m = 0;
            for (int j = 1; j < a.size(); j++) if (a.get(j) < a.get(m)) m = j;
            long y = a.remove(m);
            a.add(2 * x + y);
            ops++;
        }
        if (a.get(0) >= target) return ops;
        return -1;
    }
}
