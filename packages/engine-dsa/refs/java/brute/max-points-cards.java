import java.util.*;

class Solution {
    public int solve(int[] cards, int k) {
        int n = cards.length, best = 0;
        for (int left = 0; left <= k; left++) {
            int sum = 0;
            for (int i = 0; i < left; i++) sum += cards[i];
            for (int i = 0; i < k - left; i++) sum += cards[n - 1 - i];
            best = Math.max(best, sum);
        }
        return best;
    }
}
