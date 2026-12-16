import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[n];
        for (int r = 0; r < n; r++) {
            StringBuilder up = new StringBuilder();
            for (int i = 1; i <= r + 1; i++) up.append(i);
            String down = new StringBuilder(up).reverse().toString();
            rows[r] = up + " ".repeat(2 * (n - r - 1)) + down;
        }
        return rows;
    }
}
