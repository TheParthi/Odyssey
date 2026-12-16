import java.util.*;

class Solution {
    public int solve(int s) {
        int best = 1;
        for (int n = 2; n <= 10; n++) {
            long orTotal = 0;
            for (int j = 0; j < n; j++) {
                for (int k = 0; k < n; k++) {
                    orTotal += j | k;
                }
            }
            long total = (long) n * (n - 1) / 2 * orTotal;
            if (total > s) {
                break;
            }
            best = n;
        }
        return best;
    }
}
