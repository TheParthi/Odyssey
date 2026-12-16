import java.util.*;

class Solution {
    public int[] solve(int[] heights) {
        int n = heights.length, k = 0, tallest = 0;
        int[] tmp = new int[n];
        for (int i = n - 1; i >= 0; i--) if (heights[i] > tallest) { tmp[k++] = i; tallest = heights[i]; }
        int[] out = new int[k];
        for (int i = 0; i < k; i++) out[i] = tmp[k - 1 - i];
        return out;
    }
}
