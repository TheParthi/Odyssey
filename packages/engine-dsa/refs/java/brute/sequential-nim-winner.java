import java.util.*;

class Solution {
    private int[] piles;
    private Map<String, Boolean> memo;

    private boolean wins(int i, int r) {
        if (i == piles.length) return false;
        String key = i + ":" + r;
        Boolean cached = memo.get(key);
        if (cached != null) return cached;
        boolean result = false;
        for (int t = 1; t <= r; t++) {
            boolean next = t == r ? wins(i + 1, i + 1 < piles.length ? piles[i + 1] : 0) : wins(i, r - t);
            if (!next) {
                result = true;
                break;
            }
        }
        memo.put(key, result);
        return result;
    }

    public boolean solve(int[] piles) {
        this.piles = piles;
        this.memo = new HashMap<>();
        return wins(0, piles[0]);
    }
}
