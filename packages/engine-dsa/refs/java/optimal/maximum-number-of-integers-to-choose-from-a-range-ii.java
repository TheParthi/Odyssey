import java.util.*;

class Solution {
    public int solve(int[] banned, int n, int maxSum) {
        TreeSet<Integer> set = new TreeSet<>();
        for (int x : banned) set.add(x);
        List<Long> b = new ArrayList<>();
        b.add(0L);
        for (int x : set) b.add((long) x);
        b.add((long) n + 1);
        long budget = maxSum, count = 0;
        for (int g = 1; g < b.size(); g++) {
            long from = b.get(g - 1) + 1, to = b.get(g) - 1;
            if (from > to) continue;
            long lo = 0, hi = to - from + 1;
            while (lo < hi) {
                long mid = (lo + hi + 1) / 2;
                long cost = (from + from + mid - 1) * mid / 2;
                if (cost <= budget) lo = mid; else hi = mid - 1;
            }
            count += lo;
            budget -= (from + from + lo - 1) * lo / 2;
            if (lo < to - from + 1) break;
        }
        return (int) count;
    }
}
