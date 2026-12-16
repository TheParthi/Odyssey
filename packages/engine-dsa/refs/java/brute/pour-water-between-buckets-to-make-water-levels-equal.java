import java.util.*;

class Solution {
    public double solve(int[] buckets, int loss) {
        int[] b = buckets.clone();
        Arrays.sort(b);
        double keep = 100 - loss;
        for (int k = 1; k < b.length; k++) {
            double below = 0;
            for (int i = 0; i < k; i++) {
                below += b[i];
            }
            double above = 0;
            for (int i = k; i < b.length; i++) {
                above += b[i];
            }
            double level = (above * keep + below * 100) / ((b.length - k) * keep + k * 100);
            if (level >= b[k - 1] && level <= b[k]) {
                return level;
            }
        }
        return b[0];
    }
}
