import java.util.*;

class Solution {
    public int[] solve(String s) {
        List<Integer> good = new ArrayList<>();
        for (int i = 0; i < s.length(); i++) {
            String t = String.valueOf(i);
            for (int st = 0; st + t.length() <= s.length(); st++) {
                if (s.substring(st, st + t.length()).equals(t) && st + t.length() - 1 == i) good.add(i);
            }
        }
        int[] out = new int[good.size()];
        for (int k = 0; k < out.length; k++) out[k] = good.get(k);
        return out;
    }
}
