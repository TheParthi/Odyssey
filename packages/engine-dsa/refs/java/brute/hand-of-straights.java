import java.util.*;

class Solution {
    public boolean solve(int[] hand, int groupSize) {
        if (hand.length % groupSize != 0) return false;
        int[] sorted = hand.clone();
        Arrays.sort(sorted);
        List<Integer> rest = new ArrayList<>();
        for (int x : sorted) rest.add(x);
        while (!rest.isEmpty()) {
            int start = rest.get(0);
            for (int v = start; v < start + groupSize; v++) {
                int at = rest.indexOf(v);
                if (at == -1) return false;
                rest.remove(at);
            }
        }
        return true;
    }
}
