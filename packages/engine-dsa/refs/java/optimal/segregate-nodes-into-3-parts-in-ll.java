import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = values.length;
        int[] next = new int[n];
        int[] head = { -1, -1, -1 }, tail = { -1, -1, -1 };
        for (int i = 0; i < n; i++) {
            int g = (i + 1) % 3;
            next[i] = -1;
            if (head[g] < 0) head[g] = i; else next[tail[g]] = i;
            tail[g] = i;
        }
        int[] out = new int[n];
        int k = 0;
        for (int g = 0; g < 3; g++) for (int p = head[g]; p >= 0; p = next[p]) out[k++] = values[p];
        return out;
    }
}
