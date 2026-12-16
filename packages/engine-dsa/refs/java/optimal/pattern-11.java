import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[n];
        for (int r = 0; r < n; r++) {
            int first = (r + 1) % 2;
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i <= r; i++) sb.append((first + i) % 2);
            rows[r] = sb.toString();
        }
        return rows;
    }
}
