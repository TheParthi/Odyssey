import java.util.*;

class Solution {
    public int solve(String[] sentence, int rows, int cols) {
        int count = 0, w = 0;
        for (int r = 0; r < rows; r++) {
            int used = 0;
            while (used + sentence[w].length() <= cols) {
                used += sentence[w].length() + 1;
                w++;
                if (w == sentence.length) {
                    w = 0;
                    count++;
                }
            }
        }
        return count;
    }
}
