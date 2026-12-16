import java.util.*;

class Solution {
    public String solve(int[] ns) {
        List<String> lines = new ArrayList<>();
        for (int n : ns) {
            StringBuilder row = new StringBuilder();
            for (int k = 1; k <= 10; k++) {
                long value = 0;
                for (int r = 0; r < k; r++) value += n;
                if (k > 1) row.append(' ');
                row.append(value);
            }
            lines.add(row.toString());
        }
        return String.join("\n", lines);
    }
}
