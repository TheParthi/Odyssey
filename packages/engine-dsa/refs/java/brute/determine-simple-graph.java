import java.util.*;

class Solution {
    public boolean solve(int[] degrees) {
        List<Integer> d = new ArrayList<>();
        for (int x : degrees) d.add(x);
        while (!d.isEmpty()) {
            d.sort(Collections.reverseOrder());
            int top = d.remove(0);
            if (top > d.size() || (top > 0 && d.get(top - 1) == 0)) return false;
            for (int i = 0; i < top; i++) d.set(i, d.get(i) - 1);
        }
        return true;
    }
}
