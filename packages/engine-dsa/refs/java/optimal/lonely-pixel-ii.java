import java.util.*;

class Solution {
    public int solve(String[] picture, int target) {
        Map<String, Integer> rowCount = new HashMap<>();
        for (String row : picture) rowCount.merge(row, 1, Integer::sum);
        int[] colB = new int[picture[0].length()];
        for (String row : picture) for (int c = 0; c < row.length(); c++) if (row.charAt(c) == 'B') colB[c]++;
        int count = 0;
        for (Map.Entry<String, Integer> e : rowCount.entrySet()) {
            String row = e.getKey();
            int b = 0;
            for (int c = 0; c < row.length(); c++) if (row.charAt(c) == 'B') b++;
            if (e.getValue() != target || b != target) continue;
            for (int c = 0; c < row.length(); c++) if (row.charAt(c) == 'B' && colB[c] == target) count += target;
        }
        return count;
    }
}
