import java.util.*;

class Solution {
    public int[] solve(int lo, int hi) {
        List<Integer> out = new ArrayList<>();
        for (int x = lo; x <= hi; x++) {
            String s = String.valueOf(x);
            String back = new StringBuilder(s).reverse().toString();
            if (s.equals(back)) out.add(x);
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
