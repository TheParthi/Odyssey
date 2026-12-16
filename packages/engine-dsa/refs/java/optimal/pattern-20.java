import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[Math.max(0, 2 * n - 1)];
        for (int r = 0; r < 2 * n - 1; r++) {
            int k = r < n ? r + 1 : 2 * n - 1 - r;
            String stars = "*".repeat(k);
            rows[r] = stars + " ".repeat(2 * (n - k)) + stars;
        }
        return rows;
    }
}
