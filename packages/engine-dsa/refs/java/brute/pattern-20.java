import java.util.*;

class Solution {
    public String[] solve(int n) {
        List<String> rows = new ArrayList<>();
        for (int r = 0; r < 2 * n - 1; r++) {
            List<String> cells = new ArrayList<>();
            for (int c = 0; c < 2 * n; c++) cells.add(Math.min(c, 2 * n - 1 - c) < (r < n ? r + 1 : 2 * n - 1 - r) ? "*" : " ");
            rows.add(String.join("", cells).stripTrailing());
        }
        return rows.toArray(new String[0]);
    }
}
