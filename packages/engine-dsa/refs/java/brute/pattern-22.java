import java.util.*;

class Solution {
    public String[] solve(int n) {
        List<String> rows = new ArrayList<>();
        for (int r = 0; r < 2 * n - 1; r++) {
            List<String> cells = new ArrayList<>();
            for (int c = 0; c < 2 * n - 1; c++) cells.add(String.valueOf(n - Math.min(Math.min(r, c), Math.min(2 * n - 2 - r, 2 * n - 2 - c))));
            rows.add(String.join("", cells).stripTrailing());
        }
        return rows.toArray(new String[0]);
    }
}
