import java.util.*;

class Solution {
    public boolean solve(int[] hand, int groupSize) {
        if (hand.length % groupSize != 0) return false;
        TreeMap<Integer, Integer> count = new TreeMap<>();
        for (int card : hand) count.merge(card, 1, Integer::sum);
        for (int start : new ArrayList<>(count.keySet())) {
            int need = count.get(start);
            if (need == 0) continue;
            for (int v = start; v < start + groupSize; v++) {
                int have = count.getOrDefault(v, 0);
                if (have < need) return false;
                count.put(v, have - need);
            }
        }
        return true;
    }
}
