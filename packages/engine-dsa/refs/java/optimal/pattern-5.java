import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[n];
        for (int r = 0; r < n; r++) rows[r] = "*".repeat(n - r);
        return rows;
    }
}
