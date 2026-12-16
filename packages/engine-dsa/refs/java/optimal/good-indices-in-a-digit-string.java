import java.util.*;

class Solution {
    public int[] solve(String s) {
        List<Integer> good = new ArrayList<>();
        for (int i = 0; i < s.length(); i++) {
            String t = String.valueOf(i);
            int start = i - t.length() + 1;
            if (start >= 0 && s.substring(start, i + 1).equals(t)) good.add(i);
        }
        int[] out = new int[good.size()];
        for (int k = 0; k < out.length; k++) out[k] = good.get(k);
        return out;
    }
}
