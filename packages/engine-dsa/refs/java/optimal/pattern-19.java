import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[2 * n];
        for (int r = 0; r < 2 * n; r++) {
            int k = r < n ? r : 2 * n - 1 - r;
            String stars = "*".repeat(n - k);
            rows[r] = stars + " ".repeat(2 * k) + stars;
        }
        return rows;
    }
}
