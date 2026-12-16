import java.util.*;

class Solution {
    public int solve(String[] picture) {
        int m = picture.length;
        int n = picture[0].length();
        int lonely = 0;
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (picture[i].charAt(j) != 'B') {
                    continue;
                }
                int inRow = 0;
                int inCol = 0;
                for (int k = 0; k < n; k++) {
                    if (picture[i].charAt(k) == 'B') {
                        inRow++;
                    }
                }
                for (int k = 0; k < m; k++) {
                    if (picture[k].charAt(j) == 'B') {
                        inCol++;
                    }
                }
                if (inRow == 1 && inCol == 1) {
                    lonely++;
                }
            }
        }
        return lonely;
    }
}
