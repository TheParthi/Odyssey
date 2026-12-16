import java.util.*;

class Solution {
    public int solve(int[] data) {
        int ones = 0;
        for (int x : data) ones += x;
        int best = ones;
        for (int s = 0; s + ones <= data.length; s++) {
            int inside = 0;
            for (int j = s; j < s + ones; j++) inside += data[j];
            best = Math.min(best, ones - inside);
        }
        return best;
    }
}
