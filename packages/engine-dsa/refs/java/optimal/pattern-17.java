import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[n];
        for (int r = 0; r < n; r++) {
            StringBuilder up = new StringBuilder();
            for (int i = 0; i <= r; i++) up.append((char) ('A' + i));
            String down = new StringBuilder(up).reverse().substring(1);
            rows[r] = " ".repeat(n - r - 1) + up + down;
        }
        return rows;
    }
}
