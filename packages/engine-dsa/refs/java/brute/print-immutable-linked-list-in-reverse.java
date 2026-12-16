import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = 0;
        while (n < values.length) n++;
        int[] printed = new int[n];
        int made = 0;
        for (int k = n - 1; k >= 0; k--) {
            int steps = 0;
            int at = 0;
            while (steps < k) {
                at++;
                steps++;
            }
            printed[made++] = values[at];
        }
        return printed;
    }
}
