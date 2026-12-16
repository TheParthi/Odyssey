import java.util.*;

class Solution {
    public int solve(String[] picture, int target) {
        int count = 0;
        for (int r = 0; r < picture.length; r++) {
            for (int c = 0; c < picture[r].length(); c++) {
                if (picture[r].charAt(c) != 'B') {
                    continue;
                }
                int inRow = 0;
                for (int k = 0; k < picture[r].length(); k++) {
                    if (picture[r].charAt(k) == 'B') {
                        inRow++;
                    }
                }
                List<String> rowsWithB = new ArrayList<>();
                for (String row : picture) {
                    if (row.charAt(c) == 'B') {
                        rowsWithB.add(row);
                    }
                }
                if (inRow != target || rowsWithB.size() != target) {
                    continue;
                }
                boolean same = true;
                for (String row : rowsWithB) {
                    if (!row.equals(picture[r])) {
                        same = false;
                        break;
                    }
                }
                if (same) {
                    count++;
                }
            }
        }
        return count;
    }
}
