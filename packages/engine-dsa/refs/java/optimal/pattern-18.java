import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[n];
        for (int r = 0; r < n; r++) {
            int from = n - 1 - r;
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i <= r; i++) sb.append((char) ('A' + from + i));
            rows[r] = sb.toString();
        }
        return rows;
    }
}
