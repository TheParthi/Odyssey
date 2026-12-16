import java.util.*;

class Solution {
    public int[] solve(int[] heights) {
        int[] st = new int[heights.length];
        int top = 0;
        for (int i = 0; i < heights.length; i++) {
            while (top > 0 && heights[st[top - 1]] <= heights[i]) top--;
            st[top++] = i;
        }
        return Arrays.copyOf(st, top);
    }
}
