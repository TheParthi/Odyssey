import java.util.*;

class Solution {
    public int[] solve(int lo, int hi) {
        List<Integer> out = new ArrayList<>();
        String los = String.valueOf(lo);
        int shortest = los.length(), longest = String.valueOf(hi).length();
        for (int len = shortest; len <= longest; len++) {
            int half = (len + 1) / 2;
            int limit = 1;
            for (int i = 0; i < half; i++) limit *= 10;
            int h = len == shortest ? Integer.parseInt(los.substring(0, half)) : limit / 10;
            for (; h < limit; h++) {
                String s = String.valueOf(h);
                String tail = new StringBuilder(s.substring(0, len - half)).reverse().toString();
                long p = Long.parseLong(s + tail);
                if (p > hi) break;
                if (p >= lo) out.add((int) p);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
