import java.util.*;

class Solution {
    public String[] solve(int n) {
        String[] rows = new String[n];
        for (int r = 0; r < n; r++) {
            int start = r * (r + 1) / 2 + 1;
            StringJoiner sj = new StringJoiner(" ");
            for (int i = 0; i <= r; i++) sj.add(String.valueOf(start + i));
            rows[r] = sj.toString();
        }
        return rows;
    }
}
