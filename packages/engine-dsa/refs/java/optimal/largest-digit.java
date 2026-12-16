import java.util.*;

class Solution {
    public int solve(int n) {
        int best = 0;
        while (n > 0) {
            best = Math.max(best, n % 10);
            n /= 10;
        }
        return best;
    }
}
