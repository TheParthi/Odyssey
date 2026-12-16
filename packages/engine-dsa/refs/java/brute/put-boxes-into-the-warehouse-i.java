import java.util.*;

class Solution {
    public int solve(int[] boxes, int[] warehouse) {
        int[] b = boxes.clone();
        Arrays.sort(b);
        int n = warehouse.length;
        for (int k = Math.min(b.length, n); k > 0; k--) {
            boolean ok = true;
            for (int t = 0; t < k && ok; t++) {
                int cap = warehouse[0];
                for (int r = 1; r <= k - 1 - t; r++) cap = Math.min(cap, warehouse[r]);
                if (b[t] > cap) ok = false;
            }
            if (ok) return k;
        }
        return 0;
    }
}
