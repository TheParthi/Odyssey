import java.util.*;

class Solution {
    public int solve(int[] fruits) {
        int best = 0;
        for (int i = 0; i < fruits.length; i++) {
            Set<Integer> kinds = new HashSet<>();
            for (int j = i; j < fruits.length; j++) {
                kinds.add(fruits[j]);
                if (kinds.size() > 2) break;
                best = Math.max(best, j - i + 1);
            }
        }
        return best;
    }
}
