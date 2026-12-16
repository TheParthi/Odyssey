import java.util.*;

class Solution {
    public String[] solve(int n, int[][] edges) {
        List<String> lines = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            StringBuilder row = new StringBuilder();
            for (int j = 0; j < n; j++) {
                int bit = 0;
                for (int[] e : edges) if (e[0] == i && e[1] == j) bit = 1;
                if (j > 0) row.append(' ');
                row.append(bit);
            }
            lines.add(row.toString());
        }
        for (int i = 0; i < n; i++) {
            StringBuilder text = new StringBuilder(i + ":");
            for (int j = 0; j < n; j++) {
                for (int[] e : edges) if (e[0] == i && e[1] == j) text.append(' ').append(j);
            }
            lines.add(text.toString());
        }
        return lines.toArray(new String[0]);
    }
}
