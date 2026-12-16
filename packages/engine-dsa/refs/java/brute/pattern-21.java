import java.util.*;

class Solution {
    public String[] solve(int n) {
        List<String> rows = new ArrayList<>();
        for (int r = 0; r < n; r++) {
            List<String> cells = new ArrayList<>();
            for (int c = 0; c < n; c++) cells.add(r == 0 || r == n - 1 || c == 0 || c == n - 1 ? "*" : " ");
            rows.add(String.join("", cells).stripTrailing());
        }
        return rows.toArray(new String[0]);
    }
}
