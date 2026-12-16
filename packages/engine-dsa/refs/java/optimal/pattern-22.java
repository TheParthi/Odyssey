import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[Math.max(0, 2 * n - 1)];
        for (int r = 0; r < 2 * n - 1; r++) {
            int d = Math.min(r, 2 * n - 2 - r);
            StringBuilder left = new StringBuilder();
            for (int i = 0; i < d; i++) left.append(n - i);
            String middle = String.valueOf(n - d).repeat(2 * n - 1 - 2 * d);
            String right = new StringBuilder(left).reverse().toString();
            rows[r] = left + middle + right;
        }
        return rows;
    }
}
