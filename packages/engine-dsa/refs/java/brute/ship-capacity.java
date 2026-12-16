import java.util.*;

class Solution {
    public int solve(int[] weights, int days) {
        int low = 0, total = 0;
        for (int w : weights) {
            low = Math.max(low, w);
            total += w;
        }
        for (int cap = low; cap < total; cap++) {
            int used = 1, load = 0;
            for (int w : weights) {
                if (load + w > cap) {
                    used++;
                    load = 0;
                }
                load += w;
            }
            if (used <= days) return cap;
        }
        return total;
    }
}
