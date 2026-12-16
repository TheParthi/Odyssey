import java.util.*;

class Solution {
    public int[] solve(int[] prices) {
        int[] span = new int[prices.length];
        for (int i = 0; i < prices.length; i++) {
            int days = 1, j = i - 1;
            while (j >= 0 && prices[j] <= prices[i]) { days++; j--; }
            span[i] = days;
        }
        return span;
    }
}
