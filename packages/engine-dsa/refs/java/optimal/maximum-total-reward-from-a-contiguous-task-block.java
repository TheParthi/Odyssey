import java.util.*;

class Solution {
    public int solve(int[][] tasks) {
        int n = tasks.length;
        long[] ms = new long[n + 1], cs = new long[n + 1];
        int size = 1, head = 0;
        long D = 0, SD = 0, DL = 0, best = Long.MIN_VALUE;
        for (int r = 1; r <= n; r++) {
            D += tasks[r - 1][0];
            SD += D;
            DL += tasks[r - 1][1];
            while (head + 1 < size && ms[head + 1] * r + cs[head + 1] >= ms[head] * r + cs[head]) head++;
            best = Math.max(best, DL - SD + ms[head] * r + cs[head]);
            long m = D, c = SD - DL - r * D;
            while (size - head >= 2 && (cs[size - 2] - c) * (ms[size - 1] - ms[size - 2]) <= (cs[size - 2] - cs[size - 1]) * (m - ms[size - 2])) size--;
            ms[size] = m;
            cs[size] = c;
            size++;
        }
        return (int) best;
    }
}
