import java.util.*;

class Solution {
    int[] s, e, p; Integer[] order; long[] memo;
    long best(int pos) {
        if (pos == order.length) return 0;
        if (memo[pos] != -1) return memo[pos];
        int job = order[pos];
        int next = pos + 1;
        while (next < order.length && s[order[next]] < e[job]) next++;
        return memo[pos] = Math.max(best(pos + 1), p[job] + best(next));
    }
    public int solve(int[] startTime, int[] endTime, int[] profit) {
        s = startTime; e = endTime; p = profit;
        order = new Integer[s.length];
        for (int i = 0; i < s.length; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Integer.compare(s[a], s[b]));
        memo = new long[s.length]; Arrays.fill(memo, -1);
        return (int) best(0);
    }
}
