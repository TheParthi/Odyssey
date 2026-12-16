import java.util.*;

class Solution {
    public int[] solve(int[] heights, int volume, int k) {
        int[] h = heights.clone();
        for (int drop = 0; drop < volume; drop++) {
            int spot = k;
            for (int p = k - 1; p >= 0; p--) {
                boolean ok = true;
                for (int q = p; q < k; q++) if (h[q] > h[q + 1]) ok = false;
                if (ok && h[p] < h[spot]) spot = p;
            }
            if (spot == k) {
                for (int p = k + 1; p < h.length; p++) {
                    boolean ok = true;
                    for (int q = k; q < p; q++) if (h[q + 1] > h[q]) ok = false;
                    if (ok && h[p] < h[spot]) spot = p;
                }
            }
            h[spot]++;
        }
        return h;
    }
}
