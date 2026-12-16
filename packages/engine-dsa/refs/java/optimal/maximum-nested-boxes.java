import java.util.*;

class Solution {
    public int solve(int[][] boxes) {
        int[][] s = boxes.clone();
        Arrays.sort(s, (a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(b[1], a[1]));
        int[] tails = new int[s.length];
        int len = 0;
        for (int[] b : s) {
            int lo = 0, hi = len;
            while (lo < hi) { int mid = (lo + hi) >> 1; if (tails[mid] < b[1]) lo = mid + 1; else hi = mid; }
            tails[lo] = b[1];
            if (lo == len) len++;
        }
        return len;
    }
}
