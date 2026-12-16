import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[2 * n];
        for (int r = 0; r < 2 * n; r++) {
            int k = r < n ? r : 2 * n - 1 - r;
            rows[r] = " ".repeat(n - k - 1) + "*".repeat(2 * k + 1);
        }
        return rows;
    }
}
