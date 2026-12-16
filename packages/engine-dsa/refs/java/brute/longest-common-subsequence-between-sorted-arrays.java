import java.util.*;

class Solution {
    public int[] solve(int[][] arrays) {
        List<Integer> result = new ArrayList<>();
        for (int x : arrays[0]) {
            boolean inAll = true;
            for (int r = 1; r < arrays.length && inAll; r++) {
                boolean has = false;
                for (int y : arrays[r]) if (y == x) { has = true; break; }
                if (!has) inAll = false;
            }
            if (inAll) result.add(x);
        }
        int[] out = new int[result.size()];
        for (int i = 0; i < out.length; i++) out[i] = result.get(i);
        return out;
    }
}
