import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[n];
        for (int r = 0; r < n; r++) rows[r] = String.valueOf(r + 1).repeat(r + 1);
        return rows;
    }
}
