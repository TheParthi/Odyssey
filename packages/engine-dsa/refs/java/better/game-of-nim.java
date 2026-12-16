import java.util.*;

class Solution {
    private Map<String, Boolean> memo = new HashMap<>();

    private boolean canWin(int[] state) {
        int[] sorted = state.clone();
        Arrays.sort(sorted);
        StringBuilder key = new StringBuilder();
        for (int i = 0; i < sorted.length; i++) {
            if (i > 0) key.append(',');
            key.append(sorted[i]);
        }
        String k = key.toString();
        if (memo.containsKey(k)) return memo.get(k);
        boolean result = false;
        for (int i = 0; i < state.length && !result; i++) {
            for (int take = 1; take <= state[i] && !result; take++) {
                state[i] -= take;
                boolean next = canWin(state);
                state[i] += take;
                if (!next) result = true;
            }
        }
        memo.put(k, result);
        return result;
    }

    public boolean solve(int[] piles) {
        return canWin(piles.clone());
    }
}
