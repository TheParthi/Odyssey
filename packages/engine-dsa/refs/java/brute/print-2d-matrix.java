import java.util.*;

class Solution {
    public String solve(int[][] matrix) {
        List<String> lines = new ArrayList<>();
        for (int[] row : matrix) {
            List<String> parts = new ArrayList<>();
            for (int v : row) parts.add(String.valueOf(v));
            lines.add(String.join(" ", parts));
        }
        return String.join("\n", lines);
    }
}
