import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[n];
        for (int r = 0; r < n; r++) {
            boolean edge = r == 0 || r == n - 1;
            String middle = (edge ? "*" : " ").repeat(Math.max(0, n - 2));
            rows[r] = n == 1 ? "*" : "*" + middle + "*";
        }
        return rows;
    }
}
