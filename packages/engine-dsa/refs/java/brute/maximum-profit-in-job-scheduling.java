import java.util.*;

class Solution {
    int[] s, e, p; Integer[] order;
    long best(int pos) {
        if (pos == order.length) return 0;
        int job = order[pos];
        long skip = best(pos + 1);
        int next = pos + 1;
        while (next < order.length && s[order[next]] < e[job]) next++;
        long take = p[job] + best(next);
        return Math.max(skip, take);
    }
    public int solve(int[] startTime, int[] endTime, int[] profit) {
        s = startTime; e = endTime; p = profit;
        order = new Integer[s.length];
        for (int i = 0; i < s.length; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Integer.compare(s[a], s[b]));
        return (int) best(0);
    }
}
