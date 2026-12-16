import java.util.*;

class Solution {
    public String[] solve(int n) {
        List<String> rows = new ArrayList<>();
        for (int r = 0; r < n; r++) {
            List<String> cells = new ArrayList<>();
            for (int c = 0; c < 2 * n; c++) cells.add(c <= r ? String.valueOf(c + 1) : c >= 2 * n - 1 - r ? String.valueOf(2 * n - c) : " ");
            rows.add(String.join("", cells).stripTrailing());
        }
        return rows.toArray(new String[0]);
    }
}
