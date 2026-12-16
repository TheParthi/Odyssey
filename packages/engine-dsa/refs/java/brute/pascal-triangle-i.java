import java.util.*;

class Solution {
    public int solve(int r, int c) {
        long[] row = { 1 };
        for (int i = 2; i <= r; i++) {
            long[] next = new long[i];
            next[0] = 1;
            for (int j = 1; j < i - 1; j++) next[j] = row[j - 1] + row[j];
            next[i - 1] = 1;
            row = next;
        }
        return (int) row[c - 1];
    }
}
