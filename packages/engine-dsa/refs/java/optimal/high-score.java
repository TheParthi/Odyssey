import java.util.*;

class Solution {
    public int solve(int n, int[][] tunnels) {
        long[] dist = new long[n + 1];
        boolean[] has = new boolean[n + 1];
        has[1] = true;
        for (int round = 1; round < n; round++)
            for (int[] t : tunnels)
                if (has[t[0]] && (!has[t[1]] || dist[t[0]] + t[2] > dist[t[1]])) { dist[t[1]] = dist[t[0]] + t[2]; has[t[1]] = true; }
        boolean[] toEnd = new boolean[n + 1];
        toEnd[n] = true;
        for (int round = 1; round < n; round++)
            for (int[] t : tunnels) if (toEnd[t[1]]) toEnd[t[0]] = true;
        for (int[] t : tunnels)
            if (has[t[0]] && dist[t[0]] + t[2] > (has[t[1]] ? dist[t[1]] : 0) && toEnd[t[1]]) return -1;
        return (int) dist[n];
    }
}
