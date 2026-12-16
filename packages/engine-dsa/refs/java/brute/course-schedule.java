import java.util.*;

class Solution {
    public boolean solve(int n, int[][] prereq) {
        boolean[] done = new boolean[n];
        int taken = 0;
        boolean progress = true;
        while (progress) {
            progress = false;
            for (int c = 0; c < n; c++) {
                if (done[c]) continue;
                boolean ready = true;
                for (int[] p : prereq) if (p[0] == c && !done[p[1]]) { ready = false; break; }
                if (ready) {
                    done[c] = true;
                    taken++;
                    progress = true;
                }
            }
        }
        return taken == n;
    }
}
