import java.util.*;

class Solution {
    public int[] solve(int[] prices) {
        int n = prices.length;
        int[] span = new int[n], st = new int[n];
        int top = 0;
        for (int i = 0; i < n; i++) {
            while (top > 0 && prices[st[top - 1]] <= prices[i]) top--;
            span[i] = top == 0 ? i + 1 : i - st[top - 1];
            st[top++] = i;
        }
        return span;
    }
}
