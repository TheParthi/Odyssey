import java.util.*;

class Solution {
    public int[] solve(int low, int high) {
        List<Integer> result = new ArrayList<>();
        for (long v = low; v <= high; v++) {
            long x = v / 10, last = v % 10;
            boolean ok = true;
            while (x > 0 && ok) { ok = Math.abs(x % 10 - last) == 1; last = x % 10; x /= 10; }
            if (ok) result.add((int) v);
        }
        int[] out = new int[result.size()];
        for (int i = 0; i < out.length; i++) out[i] = result.get(i);
        return out;
    }
}
