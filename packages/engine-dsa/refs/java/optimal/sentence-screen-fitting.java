import java.util.*;

class Solution {
    public int solve(String[] sentence, int rows, int cols) {
        int n = sentence.length;
        int[] next = new int[n], times = new int[n];
        for (int i = 0; i < n; i++) {
            int w = i, used = 0, done = 0;
            while (used + sentence[w].length() <= cols) {
                used += sentence[w].length() + 1;
                w++;
                if (w == n) {
                    w = 0;
                    done++;
                }
            }
            next[i] = w;
            times[i] = done;
        }
        long count = 0;
        int w = 0;
        for (int r = 0; r < rows; r++) {
            count += times[w];
            w = next[w];
        }
        return (int) count;
    }
}
