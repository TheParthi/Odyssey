import java.util.*;

class Solution {
    long[] pts;
    long best(int v) {
        if (v <= 0) return 0;
        long skip = best(v - 1);
        long take = best(v - 2) + pts[v];
        return Math.max(skip, take);
    }
    public int solve(int[] arr) {
        int top = 0;
        for (int v : arr) top = Math.max(top, v);
        pts = new long[top + 1];
        for (int v : arr) pts[v] += v;
        return (int) best(top);
    }
}
