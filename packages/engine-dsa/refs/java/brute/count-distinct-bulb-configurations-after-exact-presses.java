import java.util.*;

class Solution {
    public int solve(int n, int presses) {
        int width = Math.min(n, 6);
        int[] masks = new int[4];
        for (int label = 1; label <= width; label++) {
            int bit = 1 << (label - 1);
            masks[0] |= bit;
            if (label % 2 == 0) masks[1] |= bit;
            if (label % 2 == 1) masks[2] |= bit;
            if (label % 3 == 1) masks[3] |= bit;
        }
        Set<Integer> states = new HashSet<>();
        states.add(masks[0]);
        for (int p = 0; p < presses; p++) {
            Set<Integer> next = new HashSet<>();
            for (int s : states) {
                for (int m : masks) next.add(s ^ m);
            }
            states = next;
        }
        return states.size();
    }
}
