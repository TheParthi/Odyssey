import java.util.*;

class Solution {
    public int[] solve(int n, int[][] prereq) {
        boolean[] done = new boolean[n];
        int[] order = new int[n];
        for (int cnt = 0; cnt < n; cnt++) {
            int pick = -1;
            for (int c = 0; c < n && pick == -1; c++) {
                if (done[c]) continue;
                boolean ready = true;
                for (int[] p : prereq) if (p[0] == c && !done[p[1]]) { ready = false; break; }
                if (ready) pick = c;
            }
            if (pick == -1) return new int[0];
            done[pick] = true;
            order[cnt] = pick;
        }
        return order;
    }
}
