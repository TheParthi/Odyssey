import java.util.*;

class Solution {
    public int solve(int[][] beacons) {
        int[][] b = beacons.clone();
        Arrays.sort(b, (p, q) -> Integer.compare(p[0], q[0]));
        int n = b.length, best = n;
        for (int k = 0; k < n; k++) {
            boolean[] gone = new boolean[n];
            int lost = k;
            for (int i = n - 1 - k; i >= 0; i--) {
                if (gone[i]) continue;
                for (int j = i - 1; j >= 0; j--)
                    if (!gone[j] && b[i][0] - b[j][0] <= b[i][1]) { gone[j] = true; lost++; }
            }
            best = Math.min(best, lost);
        }
        return best;
    }
}
